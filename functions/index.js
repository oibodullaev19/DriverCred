const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { setGlobalOptions } = require("firebase-functions/v2");
const { defineSecret } = require("firebase-functions/params");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const { GoogleGenAI } = require("@google/genai");

admin.initializeApp();
const db = admin.firestore();

const GEMINI_API_KEY = defineSecret("GEMINI_API_KEY");
const MODEL = "gemini-3.5-flash-lite";

// Safety cap: never more than 5 copies of a function running at once
setGlobalOptions({ maxInstances: 5 });

exports.summarizeReviews = onCall(
  { secrets: [GEMINI_API_KEY], timeoutSeconds: 60 },
  async (request) => {
    // 1. Only logged-in DriverCred users can call this
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Please log in.");
    }

    const driverId = request.data && request.data.driverId;
    if (typeof driverId !== "string" || driverId.length === 0) {
      throw new HttpsError("invalid-argument", "driverId is required.");
    }

    // 2. Read the driver's evaluations on the server (can't be faked by the app)
    const snap = await db
      .collection("evaluations")
      .where("driverId", "==", driverId)
      .get();

    if (snap.empty) {
      return { summary: null, count: 0 };
    }

    let latest = 0;
    const evals = snap.docs.map((d) => {
      const e = d.data();
      const ts = e.updatedAt || e.createdAt;
      const ms = ts && ts.toMillis ? ts.toMillis() : 0;
      if (ms > latest) latest = ms;
      return e;
    });

    // 3. Reuse the saved summary if no evaluation changed since last time
    const signature = `${evals.length}_${latest}`;
    const cacheRef = db.collection("aiSummaries").doc(driverId);
    const cached = await cacheRef.get();
    if (cached.exists && cached.data().signature === signature) {
      return {
        summary: cached.data().summary,
        count: evals.length,
        cached: true,
      };
    }

    // 4. Build the prompt from numbers only (no names or free text)
    const lines = evals
      .map(
        (e, i) =>
          `Employer ${i + 1}: Safety ${e.safety}/5, Equipment Care ${e.equipmentCare}/5, ` +
          `On-Time ${e.onTime}/5, Communication ${e.communication}/5, ` +
          `Would rehire: ${e.rehireEligible ? "Yes" : "No"}`,
      )
      .join("\n");

    const prompt =
      "You write short review summaries for DriverCred, an app where employers " +
      "evaluate CDL truck drivers on a 1-5 scale.\n" +
      "Summarize the evaluations below in 2-3 plain sentences, under 60 words.\n" +
      "Rules: use only the data given; mention the driver's strongest areas and any " +
      "area below 3 as room to improve; mention how many employers would rehire; " +
      "do not guess about personality; do not make a hiring recommendation; " +
      "do not use names.\n\n" +
      `Evaluations (${evals.length}):\n${lines}`;

    // 5. Ask Gemini (the key stays on the server)
    let text = "";
    try {
      const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY.value().trim() });
      const result = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
      });
      text = (result.text || "").trim();
    } catch (err) {
      logger.error("Gemini request failed", err);
      throw new HttpsError(
        "unavailable",
        "AI summary is unavailable right now.",
      );
    }

    if (!text) {
      throw new HttpsError(
        "unavailable",
        "AI summary is unavailable right now.",
      );
    }

    // 6. Save it so the next viewer doesn't trigger another AI call
    await cacheRef.set({
      driverId,
      summary: text,
      signature,
      count: evals.length,
      model: MODEL,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { summary: text, count: evals.length };
  },
);
