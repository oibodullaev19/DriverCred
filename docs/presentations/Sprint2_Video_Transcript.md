# DriverCred – Sprint 2 Video Transcript

**Slide 1.** Hi, I'm Omon Ibodullaev, and this is the Sprint 2 review of DriverCred, a project I'm building. DriverCred is a mobile app that gives commercial truck drivers a verified professional reputation, and gives employers a trusted way to verify a driver's employment history. Today I will cover my feedback, a short Sprint 1 recap, and what I built in Sprint 2.

**Slide 2.** At the November 2 review, my client Dr. G and reviewer Mishree gave me sixteen pieces of feedback, and every item is now addressed. In the app, I replaced the 'Enter your' hints on the Create Account forms with simple examples like John, Smith and an email address. Employment history now covers only the last five years, because older jobs are no longer relevant. And to keep DriverCred inclusive, new drivers who just finished CDL school can add their school instead of a job. I also added a database arrow to Log In and separate use case diagrams for drivers and employers.

**Slide 3.** The rest of the feedback was about the diagrams. On the sequence diagrams, profile information is now saved only when the check succeeds, and the Save Job step shows the retry loop. I simplified the hierarchical task analysis, used arrows instead of a Back label on the state machine, and standardized the box colors so every diagram uses the same color for the same kind of screen.

**Slide 4.** First, a short recap of Sprint 1.

**Slide 5.** This chart compares DriverCred with existing driver platforms. At the end of Sprint 1, the mobile-first design was completed, and the core features, like driver profiles and employment verification, were in progress.

**Slide 6.** In Sprint 1, I designed every screen as a Figma wireframe before coding. A wireframe is a simple black-and-white sketch that shows where everything goes. Here are the Welcome page and the Log In page.

**Slide 7.** These are the Create Account wireframes. The user chooses a role, driver or employer, and then fills in the form for that role.

**Slide 8.** And these are the email verification message and the Forgot Password page.

**Slide 9.** Here is the real app, built with React Native, Expo and Firebase.

**Slide 10.** Creating an account starts with choosing a role. Every field is required, and passwords must be at least 15 characters.

**Slide 11.** New users must verify their email before logging in, and the password reset message never reveals whether an email is registered, which protects privacy.

**Slide 12.** The Sprint 1 design diagrams look at the same app from different angles. A use case diagram shows who uses the system and what they can do.

**Slide 13.** This one zooms into Create Account, where the user picks driver or employer.

**Slide 14.** A sequence diagram shows the order of steps from top to bottom, between the user, the screen, the app's logic and the database. Here is Log In, with a success path and an error path.

**Slide 15.** Forgot Password follows the same pattern.

**Slide 16.** And these are the Create Account sequences for a driver,

**Slide 17.** and for an employer.

**Slide 18.** A hierarchical task analysis breaks a goal into smaller tasks, like a family tree: from running the app, to Log In, Create Account and Forgot Password.

**Slide 19.** This one breaks Create Account into the driver and employer paths.

**Slide 20.** The data and control flow diagram combines two views. Blue arrows show how the user moves between screens, and red arrows show what data is sent and where it is stored.

**Slide 21.** A finite state machine treats each screen as a state, and shows exactly what moves the app from one state to the next, for example from Log In to the Dashboard only when login succeeds.

**Slide 22.** And the Level 1 diagram zooms inside Log In: waiting for the user's input, then verifying the login.

**Slide 23.** Now, Sprint 2.

**Slide 24.** The goal of Sprint 2 was the driver account: giving every driver a professional profile and an employment history. My Profile stores the phone number, city and state, CDL class, CDL state, endorsements, years of experience and a short About Me. Employment History lists past jobs, newest first, and drivers can add, edit or delete a job. I also published Firestore security rules, so drivers can only change their own profile and jobs. The employer side comes next.

**Slide 25.** Here is the updated comparison chart. After Sprint 2, driver participation and the driver professional profile are completed. These are features where existing platforms are limited or give drivers no control at all. Employment verification and the consent workflow are the next steps.

**Slide 26.** As in Sprint 1, I designed the new screens in Figma first: the Driver Dashboard, My Profile, Employment History, and the Add or Edit Job form.

**Slide 27.** And here are the real app screens. The dashboard cards open My Profile and Employment History. My Profile uses tap-to-select buttons for CDL class and endorsements, so drivers can fill it in quickly on a phone. Employment History shows each job with its dates, and tapping a job opens it for editing.

**Slide 28.** The app also checks the information before saving it. Profile Saved confirms the profile was stored. Check Dates appears when a date is not in month and year format, or the end date is before the start date. Job Saved confirms a new job, and deleting a job asks for confirmation first, so nothing is removed by accident.

**Slide 29.** Now the Sprint 2 diagrams. This use case diagram shows what a driver can do from the Driver Dashboard: edit My Profile, view Employment History, and add or edit a job. The yellow ovals are the information each action needs, all stored in the Firebase database.

**Slide 30.** This sequence diagram shows editing a profile. The driver taps My Profile, the app loads the saved profile from the database, the driver enters their information and taps Save Profile. The database checks it, and on success the driver returns to the dashboard. On error, they stay on My Profile with a message.

**Slide 31.** The Add Job sequence works the same way. The driver opens Employment History, taps Add Job, enters the company, position and dates, and taps Save Job. The job is saved only if the check succeeds. Otherwise the driver can correct it and try again.

**Slide 32.** This hierarchical task analysis shows the driver's tasks as a tree: from the Driver Dashboard to My Profile, Employment History and then Add or Edit Job, and finally Log Out.

**Slide 33.** The data and control flow diagram now includes the driver screens in the green area. Blue arrows show how the driver moves between the dashboard and the new screens, and red arrows show the profile and job information saved to two new data stores in Firestore.

**Slide 34.** Finally, the finite state machine for Sprint 2. Each box is a screen with three parts: Entry, how you get there; Do, what happens there; and Exit, where you can go next.

**Slide 35.** The top half is the account flow from Sprint 1, which leads to the Dashboard after a successful login.

**Slide 36.** And the bottom half is new in Sprint 2: from the Dashboard the driver can open My Profile or Employment History, and from Employment History they can add or edit a job. A failed save keeps the driver on the same screen until the information is correct.

**Slide 37.** In Sprint 3, I will build the employer side. Employers will search for drivers by name, CDL class and state, view a driver's profile and request verification. The driver then approves or denies the request, and only after approval can the employer see the employment history. This completes DriverCred's core idea: verified information, with the driver in control.

**Slide 38.** Thank you for watching. The code is on GitHub, and the links to my GitHub repository and LinkedIn post are in the description below.
