/*
  EVERY WORD IN THE WRAPPED LIVES IN THIS FILE.

  To change words      Edit the text between the "double quotes", save, refresh the page.
  To change questions  Each person's own questions are under "people", by name.
  To hide a screen     Change  on: true  to  on: false.
  To reorder screens   In "personal" or "guest", move a whole block, from its { to its }, up or down.
  To hide a line       Make it empty: ""

  {likeThis}           Filled in from the data. Move it or delete it, but keep the spelling.
                       What each one means is listed at the very end of this file.
  A quote mark inside a sentence: use curly ones “ ” so the file does not break.
  Keep the comma at the end of each line.

  The order people see:  "everyone" (the opening), "name", "hello", "personal" and "closing".
  Someone who isn't on the list sees "guest" instead of the personal part.
  The thank-you and the links are under "closing". Who is in it at all is in data/cast.js.
*/

window.WRAPPED_COPY = {

  // The opening.
  everyone: [
    {
      id: "cover", on: true,
      dots: "20|26", // spelled out in balls. Letters and digits only. A phone starts a new line at |
      headline: "Wrapped",
      body: "A look back at our year together.",
      note: "Best with the sound on."
    }
  ],

  // Then the five names, each on a ball of its own. "tap" is for phones.
  name: {
    click: "Click on your name",
    tap: "Tap on your name",
    body: ""
  },

  // Right after the name. The headline is their name, as large as it fits.
  hello: {
    id: "hello", on: true,
    body: "Here is our year.",
    balls: "Each ball is one thing we worked on together. Touch one to see what it was." // not shown when there are only a few
  },

  // Everything after that, in this order. "quiz: true" means it is a question.
  // Each { id: "own" } takes the next questions from "people" below: "take" says how many.
  // A screen is skipped when there isn't enough for a clear or kind answer.
  personal: [
    { id: "own", on: true, take: 1 },
    {
      id: "first", on: true, quiz: true,
      ask: "Which of these did we work on first?",
      answer: "That was in {firstMonth}."
    },
    {
      id: "count", on: true, quiz: true,
      ask: "How many things did we work on together, {name}?",
      answer: "{tasks}. Thank you for all of them."
    },
    { id: "own", on: true, take: 1 },
    {
      id: "month", on: true, quiz: true,
      ask: "Which month did we work together the most?",
      answer: "{busyMonth}. We started {monthTasks} things together that month."
    },
    {
      id: "busiest", on: true,
      headline: "{busyTasks} things in one week",
      body: "The week of {busyWeek} was our busiest."
    },
    {
      id: "year", on: true,
      headline: "Our year, month by month",
      body: "Touch a ball to see what it was."
    },
    { id: "own", on: true, take: 1 },
    {
      id: "theme", on: true, quiz: true,
      ask: "What did we work on the most together?",
      answer: "{theme}."
    },
    {
      id: "genres", on: true,
      headline: "What we worked on the most",
      body: "The areas we worked on together."
    },
    {
      // Three things we did together and one we didn't, all from the same area.
      id: "odd", on: true, quiz: true,
      ask: "Which of these did we not work on together?",
      answer: "That one was with {others}."
    },
    {
      // Only for the two from my own team.
      id: "partner", on: true, quiz: true,
      ask: "Which developer did we work with the most?",
      answer: "{partner}, on {partnerTasks} of our things."
    },
    { id: "own", on: true, take: 1 },
    {
      id: "months", on: true, quiz: true,
      ask: "In how many months of this year did we work together?",
      answer: "{activeMonths} out of 12."
    },
    { id: "own", on: true, take: 9 },
    {
      id: "words", on: true,
      headline: "Our words of the year",
      body: "The words that came up the most in our work.",
      // Words left out, in the singular.
      skip: "the for and in on of to with from at by after before when not no new only all an as is into up part one per without phase fix bug issue update change flow logic modification up or can it non number name case jan samarth"
    },
    {
      // One thing from each month with this person.
      id: "timeline", on: true,
      headline: "Our year together",
      body: "One thing from each month."
    },
    {
      // For people with up to six shared tasks.
      id: "few", on: true,
      headline: "What we worked on",
      body: "The things we did together."
    },
    {
      // Only for the developers in the top five.
      id: "devs", on: true,
      headline: "You’re in my top five developers",
      topDev: "You’re my number one developer",
      body: "By how many things we worked on together."
    },
    {
      id: "band", on: true,
      above: "My go-to person for",
      headline: "{role}",
      share: "You were on {roleTasks} of the {allTasks} things I did for this. Thank you."
    },
    {
      // Only for people who have a "thanks" of their own under "people" below.
      id: "thanks", on: true,
      headline: "Thank you, {name}"
    },
    {
      id: "list", on: true,
      headline: "All our work",
      body: "Everything we worked on, in order."
    },
    {
      id: "card", on: true,
      headline: "Your card",
      body: "",
      save: "Save as a picture",
      file: "{name} Wrapped 2026",
      title: "Wrapped 2026",
      together: "Worked on", genre: "Top area", month: "Busiest month", band: "My go-to for", since: "When"
    }
  ],

  // The questions made for one person. "task" is the id, in data/tasks.js, of the work it is about.
  // Add, remove or reword any of them. "right" must match one of the options exactly.
  // The page mixes the options up, except for numbers, which stay in order.
  // "thanks" is a screen of its own near the end. It is for the two from my own team. {tasks} is how many things we did.
  // "note" is optional: write a few words for that person and they appear on the last screen.
  people: {
    "anchal": {
      thanks: "You were on my team, and we did {tasks} things together. That is more than I did with anyone else. I could not have done this year without you.",
      note: "",
      questions: [
        {
          task: "t-lead-requalification-restriction",
          ask: "After how many days did a lead go back for requalification, Anchal?",
          options: ["10 days", "15 days", "20 days", "30 days"],
          right: "20 days",
          answer: "We made some new rules for it in August."
        },
        {
          task: "t-site-visit-recording-fixes",
          ask: "Site visits needed a geo-tagged photo and an OTP. Then what?",
          options: ["Either one was enough", "Only the photo", "Only the OTP", "Only a signature"],
          right: "Either one was enough",
          answer: "We fixed that in October."
        },
        {
          task: "t-no-marking-as-lost-once-the-po-is-signed",
          ask: "After which step could a project no longer be marked as lost?",
          options: ["PO signed", "Proposal shared", "Site survey done", "Advance paid"],
          right: "PO signed",
          answer: "One of the first things we did together."
        },
        {
          task: "t-mask-lead-source-for-the-sales-team",
          ask: "We hid the lead source from sales. Which one could they still see?",
          options: ["Referral", "Google Ads", "Website", "Meta"],
          right: "Referral",
          answer: "Everything but referrals was hidden."
        },
        {
          task: "t-reliance-insurance-integration",
          ask: "Which company did we integrate for insurance?",
          options: ["Reliance", "Tata AIG", "ICICI Lombard", "HDFC Ergo"],
          right: "Reliance",
          answer: "That was in July."
        },
        {
          task: "t-cancellation-approvals-one-level-below-smh",
          ask: "Cancellation approvals went one level below whom?",
          options: ["SMH", "TCH", "AGM", "TC2"],
          right: "SMH",
          answer: "That was in October."
        },
        {
          task: "t-google-ads-lead-source-integration",
          ask: "Which lead source did we connect in October?",
          options: ["Google Ads", "Meta", "JustDial", "LinkedIn"],
          right: "Google Ads",
          answer: "Google Ads leads started coming in."
        }
      ]
    },
    "divyanshu": {
      thanks: "You were on my team, and we did {tasks} things together. Proposals, showcase homes, exports, design: you helped me with all of it. I could not have done this year without you.",
      note: "",
      questions: [
        {
          task: "t-referral-details-in-the-qc-form",
          ask: "Who got to add referral leads in the QC form, Divyanshu?",
          options: ["The site engineer", "The SM", "The TC", "The designer"],
          right: "The site engineer",
          answer: "Right there at the site, from June."
        },
        {
          task: "t-leads-export-beyond-30-days",
          ask: "The leads export used to stop at 30 days. What did we take it to?",
          options: ["45 days", "60 days", "90 days", "180 days"],
          right: "90 days",
          answer: "Three times as long."
        },
        {
          task: "t-remove-payment-qr-codes-from-the-po",
          ask: "What did we take out of the PO in December?",
          options: ["Payment QR codes", "The watermark", "The lender consent clause", "The warranty page"],
          right: "Payment QR codes",
          answer: "One of our last ones."
        },
        {
          task: "t-showcase-homes-added-by-tch",
          ask: "Who got to add showcase homes in September?",
          options: ["TCH", "TC2", "SMH", "AGM"],
          right: "TCH",
          answer: "The TCH could add them too."
        },
        {
          task: "t-sprinkler-warranty-in-po-proposal-and-dpr",
          ask: "The sprinkler warranty went into the PO, the proposal and what else?",
          options: ["DPR", "TFR", "WCR", "BOM"],
          right: "DPR",
          answer: "All three, in December."
        },
        {
          task: "t-inverter-changes-in-the-pre-configured-bom",
          ask: "What replaced the Freyr inverter in the 5 kW single-phase BOM?",
          options: ["Polycab", "Growatt", "Havells", "Sungrow"],
          right: "Polycab",
          answer: "That was in November."
        },
        {
          task: "t-decentro-integration-phase-2-penny-drop",
          ask: "What was phase 2 of the Decentro integration?",
          options: ["Penny drop", "PAN validation", "Credit score check", "Name match"],
          right: "Penny drop",
          answer: "The bank account check."
        }
      ]
    },
    "aditya": {
      note: "",
      questions: [
        {
          task: "t-zero-advance-for-jan-samarth-up-to-3-kw",
          ask: "Up to what size was the zero advance for Jan Samarth, Aditya?",
          options: ["2 kW", "3 kW", "4 kW", "5 kW"],
          right: "3 kW",
          answer: "Zero advance, up to 3 kW."
        },
        {
          task: "t-geo-tagged-photo-in-tfr-documents",
          ask: "Which loan did we need the geo-tagged photo for?",
          options: ["Jan Samarth", "NBFC", "Ecofy", "Credit Fair"],
          right: "Jan Samarth",
          answer: "Only for Jan Samarth cases."
        },
        {
          task: "t-decentro-integration-phase-2-penny-drop",
          ask: "What was phase 2 of the Decentro integration?",
          options: ["Penny drop", "PAN validation", "Credit score check", "Name match"],
          right: "Penny drop",
          answer: "The bank account check."
        },
        {
          task: "t-120-month-tenure-and-editable-tenure-at-sanction",
          ask: "Which loan tenure did we add in February?",
          options: ["84 months", "96 months", "120 months", "180 months"],
          right: "120 months",
          answer: "And the tenure could be changed at sanction too."
        },
        {
          task: "t-exotel-number-masking",
          ask: "Which tool did we use for number masking?",
          options: ["Exotel", "Gupshup", "Decentro", "Zoho Desk"],
          right: "Exotel",
          answer: "The customer’s number stays hidden."
        },
        {
          task: "t-credit-score-check-before-2nd-instalment",
          ask: "Before which instalment did we check the credit score?",
          options: ["1st", "2nd", "3rd", "4th"],
          right: "2nd",
          answer: "For Jan Samarth cases, in December."
        },
        {
          task: "t-customers-can-t-refer-their-own-project",
          ask: "Which referral did we stop in November?",
          options: ["Your own project", "A cancelled project", "A commercial project", "A family member’s project"],
          right: "Your own project",
          answer: "No more referring yourself."
        }
      ]
    },
    "naidu": {
      note: "",
      questions: [
        {
          task: "t-watermark-in-the-po",
          ask: "Where did the watermark go in the PO, Naidu?",
          options: ["On every page", "On the first page", "On the signature page", "On the price page"],
          right: "On every page",
          answer: "Every page, in every PO."
        },
        {
          task: "t-inverter-changes-in-the-pre-configured-bom",
          ask: "What replaced the Freyr inverter in the 5 kW single-phase BOM?",
          options: ["Polycab", "Growatt", "Havells", "Sungrow"],
          right: "Polycab",
          answer: "That was in November."
        },
        {
          task: "t-sprinkler-warranty-in-po-proposal-and-dpr",
          ask: "The sprinkler warranty went into the PO, the proposal and what else?",
          options: ["DPR", "TFR", "WCR", "BOM"],
          right: "DPR",
          answer: "All three, in December."
        },
        {
          task: "t-discom-logic-change-for-5-kw-single-phase",
          ask: "Which DISCOM’s logic did we change for 5 kW single phase?",
          options: ["APEPDCL", "APSPDCL", "TGSPDCL", "KSEB"],
          right: "APEPDCL",
          answer: "That was in August."
        },
        {
          task: "t-name-change-accuracy-check-using-ocr",
          ask: "On how many cases did we test the OCR name check?",
          options: ["50", "100", "200", "500"],
          right: "100",
          answer: "We compared the cancelled cheque with the e-bill."
        },
        {
          task: "t-dbs-account-details-in-the-po",
          ask: "Which bank’s details did we add to the PO in January?",
          options: ["DBS", "HDFC", "ICICI", "Axis"],
          right: "DBS",
          answer: "One of the first things we did."
        },
        {
          task: "t-kerala-e-bill-accepted-for-two-months",
          ask: "For how many months did we start accepting a Kerala e-bill?",
          options: ["1 month", "2 months", "3 months", "6 months"],
          right: "2 months",
          answer: "That was in November."
        }
      ]
    },
    "dinesh": {
      note: "",
      questions: [
        {
          task: "t-leads-export-beyond-30-days",
          ask: "The leads export used to stop at 30 days. What did we take it to, Dinesh?",
          options: ["45 days", "60 days", "90 days", "180 days"],
          right: "90 days",
          answer: "Three times as long."
        },
        {
          task: "t-showcase-homes-added-by-tch",
          ask: "Who got to add showcase homes in September?",
          options: ["TCH", "TC2", "SMH", "AGM"],
          right: "TCH",
          answer: "The TCH could add them too."
        },
        {
          task: "t-move-data-from-s3-to-glacier-instant",
          ask: "Where did we move our S3 data?",
          options: ["Glacier Instant", "Glacier Flexible", "Glacier Deep Archive", "S3 Infrequent Access"],
          right: "Glacier Instant",
          answer: "Glacier, the instant one."
        },
        {
          task: "t-confirmation-before-sending-to-peer-review",
          ask: "What did we add before a project goes to peer review?",
          options: ["A confirmation pop-up", "A remarks box", "An OTP", "A checklist"],
          right: "A confirmation pop-up",
          answer: "One more “are you sure?”"
        },
        {
          task: "t-cancellation-approvals-one-level-below-smh",
          ask: "Cancellation approvals went one level below whom?",
          options: ["SMH", "TCH", "AGM", "TC2"],
          right: "SMH",
          answer: "That was in October."
        },
        {
          task: "t-all-crons-moved-to-a-separate-server",
          ask: "What got its own server in November?",
          options: ["The CRONs", "The exports", "The WhatsApp messages", "The file uploads"],
          right: "The CRONs",
          answer: "All the CRONs moved out."
        },
        {
          task: "t-no-credit-note-for-dues-under-rs1",
          ask: "Below which amount did we stop sending credit notes?",
          options: ["₹1", "₹10", "₹50", "₹100"],
          right: "₹1",
          answer: "Yes, one rupee."
        }
      ]
    },
    "jayasri": {
      note: "",
      questions: [
        {
          task: "t-auto-dial-for-tc1",
          ask: "Who had auto-dial before TC1 got it, Jayasri?",
          options: ["TCH", "SM", "SMH", "Loans team"],
          right: "TCH",
          answer: "First TCH, then TC1."
        },
        {
          task: "t-fep-linked-directly-to-zoho-books",
          ask: "When we linked FEP to Zoho Books, what did we skip?",
          options: ["Zoho CRM", "Zoho Desk", "Zoho People", "Zoho Sign"],
          right: "Zoho CRM",
          answer: "FEP went straight to Books."
        },
        {
          task: "t-customer-radius-to-serviceable-city",
          ask: "The customer radius is the distance to what?",
          options: ["The serviceable city", "The nearest branch", "The nearest showcase home", "The warehouse"],
          right: "The serviceable city",
          answer: "We added it in the TC module."
        },
        {
          task: "t-gst-number-optional-for-commercial-projects",
          ask: "For which projects did the GST number become optional?",
          options: ["Commercial", "Residential", "MSME", "Housing society"],
          right: "Commercial",
          answer: "No more dummy numbers."
        },
        {
          task: "t-delay-compensation-cap",
          ask: "What did we put a cap on in November?",
          options: ["Delay compensation", "Referral bonus", "Sales discount", "Refund amount"],
          right: "Delay compensation",
          answer: "One of our last ones."
        },
        {
          task: "t-loan-process-in-parallel-with-site-survey",
          ask: "What did we run in parallel with the loan process?",
          options: ["Site survey", "Net metering", "Procurement", "Design"],
          right: "Site survey",
          answer: "Two steps at the same time."
        },
        {
          task: "t-project-tracking-link-in-whatsapp-messages",
          ask: "Which link did we add to our WhatsApp messages?",
          options: ["Project tracking", "Payment", "Referral", "Document upload"],
          right: "Project tracking",
          answer: "So customers could follow their own project."
        }
      ]
    },
    "murali-krishna": {
      note: "",
      questions: [
        {
          task: "t-reslink-survey-tool-integration",
          ask: "Where can you open a design that comes from Reslink, Murali?",
          options: ["SketchUp", "AutoCAD", "PVsyst", "HelioScope"],
          right: "SketchUp",
          answer: "A 3D model of the site, ready for SketchUp."
        },
        {
          task: "t-mask-lead-source-for-the-sales-team",
          ask: "We hid the lead source from sales. Which one could they still see?",
          options: ["Referral", "Google Ads", "Website", "Meta"],
          right: "Referral",
          answer: "Everything but referrals was hidden."
        },
        {
          task: "t-21-day-custom-structure-clause",
          ask: "How many days are in the custom structure clause?",
          options: ["14 days", "15 days", "21 days", "30 days"],
          right: "21 days",
          answer: "In the proposal and the PO."
        },
        {
          task: "t-attach-e-bill-and-site-map-to-custom-proposals",
          ask: "We attached the e-bill to custom proposals. What went with it?",
          options: ["Site map", "Roof photo", "Shadow report", "Sanction letter"],
          right: "Site map",
          answer: "Both, from July."
        },
        {
          task: "t-no-auto-discount-for-up-and-odisha-residential",
          ask: "Which two states lost the auto discount in December?",
          options: ["UP and Odisha", "UP and Kerala", "Odisha and West Bengal", "Telangana and Maharashtra"],
          right: "UP and Odisha",
          answer: "For residential projects."
        },
        {
          task: "t-heic-images-in-project-tracker-documents",
          ask: "Which photos would not open in the project tracker?",
          options: ["HEIC", "WebP", "TIFF", "PNG"],
          right: "HEIC",
          answer: "iPhone photos. We fixed that in August."
        },
        {
          task: "t-block-reversed-dates-in-exports",
          ask: "What did we block in exports in November?",
          options: ["An end date before the start date", "More than 90 days at once", "The same export twice", "Exports without a filter"],
          right: "An end date before the start date",
          answer: "No more going back in time."
        }
      ]
    }
  },

  verdict: { right: "That’s right.", wrong: "Not quite." },

  // What someone was the go-to person for, by the area of work that was most theirs.
  band: {
    "Proposals, POs and pricing":         { role: "Proposals", why: "Thank you for all your help with this." },
    "Loans and lenders":                  { role: "Loans", why: "Thank you for all your help with this." },
    "Leads and telecalling":              { role: "Leads", why: "Thank you for all your help with this." },
    "Cancellations and refunds":          { role: "Refunds", why: "Thank you for all your help with this." },
    "Design, survey and site":            { role: "Site surveys", why: "Thank you for all your help with this." },
    "Referrals and customer touchpoints": { role: "Referrals", why: "Thank you for all your help with this." },
    "Reports, dashboards and exports":    { role: "Reports", why: "Thank you for all your help with this." },
    "Integrations":                       { role: "Integrations", why: "Thank you for all your help with this." },
    "QB tools and under the hood":        { role: "QB tools", why: "Thank you for all your help with this." },
    "Sales, targets and WON":             { role: "Sales", why: "Thank you for all your help with this." }
  },

  // The last screen.
  closing: {
    on: true,
    dots: "Thank |you", // spelled out in balls
    headline: "This wouldn’t be possible without you",
    body: "Thank you, guys.",
    you: "And you especially, {name}.",
    team: "And you especially, {name}, for being on my team.",
    above: "Let’s stay in touch",
    links: [
      { label: "LinkedIn", url: "https://www.linkedin.com/in/rahul-c-v-63ba8a234/" },
      { label: "WhatsApp", url: "https://wa.me/919362217317" },
      { label: "Instagram", url: "https://www.instagram.com/sircvrahul/" },
      { label: "Email", url: "mailto:rahulcv1003@gmail.com" },
      { label: "Snapchat", url: "https://www.snapchat.com/add/sircvrahul" },
      { label: "GitHub", url: "https://github.com/rahulcv1003" }
    ],
    all: { label: "All my links", url: "https://rahulcv1003.github.io/links/" }
  },

  // Buttons and labels.
  settings: {
    pageTitle: "Wrapped 2026",
    start: "Play",
    next: "Next",
    back: "Back",
    skip: "Skip",
    restart: "Play again",
    changeName: "Change person",
    ourTasks: "Our tasks",
    close: "Close",
    yourPick: "your pick",
    musicOn: "Music is on",
    musicOff: "Music is off",
    musicVolume: 0.8, // from 0 to 1
    task: "thing", tasks: "things",
    withWord: "with", alsoWith: "also with", and: "and", others: "others", other: "other",
    to: "to",
    noData: "The task data did not load. Check that data/tasks.js is in the folder.",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
  }
};

/*
  WHAT THE PLACEHOLDERS MEAN

  About one person
  name            the person                              tasks            tasks shared with Rahul
  busyMonth       month they started the most together    firstMonth       month of the first one
  monthTasks      how many that was                       theme            the area they shared most of
  busyWeek        week with most going on, "18 August"    busyTasks        how many that was
  activeMonths    months with shared work                 month            the month of the first or latest one
  role            what they were the go-to for            roleTasks        shared tasks in that area
  allTasks        all tasks in that area
  others          who the odd one out was with
*/
