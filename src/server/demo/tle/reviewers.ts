/**
 * The Reviewers for TLE 9/10 ICT, from the teacher's End-of-Term 1
 * Summative Test papers (Telecommunications and Computer Programming): the
 * same 50 items each, for practice in Momo before the paper test. Fixed
 * here: the answer key for Telecom items 19, 24 and 45, and Computer
 * Programming item 30 (choices C and D were the same).
 */
import { examKindOf } from "../../../lib/exam";
import { AP10_EXAM } from "../exams/ap10";
import { ENGLISH10_EXAM } from "../exams/english10";
import { FILIPINO10_EXAM } from "../exams/filipino10";
import { MAPEH10_EXAM } from "../exams/mapeh10";
import { MATH10_EXAM } from "../exams/math10";
import { SCIENCE10_EXAM } from "../exams/science10";
import { VALUES10_EXAM } from "../exams/values10";
import { GRADE7_EXAMS } from "../exams/g7";
import { GRADE8_EXAMS } from "../exams/g8";
import { GRADE9_EXAMS } from "../exams/g9";
import { TLE9_EXAMS } from "../exams/tle9";
import { TLE10_EXAMS } from "../exams/tle10";
import { TLE_SECTOR_EXAMS } from "../exams/tle-sectors";
import { TLE_SHS_EXAMS } from "../exams/tle-shs";
import type { QuizItem } from "../grade10-quiz";

const item = (
  q: string,
  choices: [string, string, string, string],
  answer: 0 | 1 | 2 | 3,
  why: string,
): QuizItem => ({ q, choices, answer, why });

export const TELECOM_REVIEWER: QuizItem[] = [
  // 1
  item(
    "Which of the following is a common service provided by a contact center?",
    [
      "Manufacturing electronic equipment",
      "Preparing agricultural production plans",
      "Handling customer inquiries and concerns",
      "Designing buildings and construction plans",
    ],
    2,
    "Contact centers help customers: they answer questions and handle concerns.",
  ),
  // 2
  item(
    "Which contact center role primarily involves answering customer calls and providing assistance?",
    [
      "Technical Designer",
      "Database Programmer",
      "Network Installation Technician",
      "Customer Service Representative",
    ],
    3,
    "A Customer Service Representative answers calls and helps customers.",
  ),
  // 3
  item(
    "Why is effective communication important in the contact center industry?",
    [
      "It allows employees to avoid using customer records.",
      "It helps employees finish calls without asking questions from customers.",
      "It enables employees to transfer all customer concerns to their supervisors.",
      "It helps employees understand concerns and provide appropriate assistance.",
    ],
    3,
    "Good communication helps the agent understand the concern and give the right help.",
  ),
  // 4
  item(
    "Mika wants a career where she can answer customer calls, understand their concerns, provide solutions, and record customer information in a computer system.\nWhich contact center career best matches her skills and interests?",
    [
      "Graphic Design Assistant",
      "Computer Hardware Technician",
      "Network Installation Technician",
      "Customer Service Representative",
    ],
    3,
    "Mika's skills (answering calls, solving concerns, recording information) fit a Customer Service Representative.",
  ),
  // 5
  item(
    "Which contact center jargon refers to the average time an agent spends handling a customer interaction?",
    [
      "Call Transfer Rate",
      "First Call Resolution",
      "Average Handle Time",
      "Customer Satisfaction Score",
    ],
    2,
    "AHT means Average Handle Time: the average time an agent spends on one customer interaction.",
  ),
  // 6
  item(
    "During a contact center orientation, a trainer reminds new agents to “check the CRM before assisting the customer.”\nWhich system is the trainer referring to?",
    [
      "Call Recording Management system",
      "Computer Resource Monitoring system",
      "Customer Routing Management system",
      "Customer Relationship Management system",
    ],
    3,
    "CRM means Customer Relationship Management: the system that keeps customer records.",
  ),
  // 7
  item(
    "A caller asks, “Can I speak to a supervisor?” The agent says, “I will escalate your concern.”\nWhat does escalate mean in contact center work?",
    [
      "End the customer call immediately",
      "Record the concern for future follow-up",
      "Place the customer on hold for assistance",
      "Refer the concern to a higher support level",
    ],
    3,
    "To escalate means to pass the concern to a higher level, like a supervisor.",
  ),
  // 8
  item(
    "During a customer service call, an agent is unable to resolve the customer's concern and needs assistance from a supervisor. The agent places the customer on hold while asking the supervisor for help.\nWhich contact center jargon best describes this situation?",
    [
      "The agent is making an escalation.",
      "The agent is conducting an outbound call.",
      "The agent is completing a first call resolution.",
      "The agent is performing a quality assurance review.",
    ],
    0,
    "Asking a supervisor for help with a concern the agent can't solve is an escalation.",
  ),
  // 9
  item(
    "Which type of call is initiated by a customer who contacts a company for assistance?",
    [
      "An internal service call",
      "An inbound customer call",
      "An automated service call",
      "An outbound customer call",
    ],
    1,
    "An inbound call comes IN: the customer calls the company.",
  ),
  // 10
  item(
    "A contact center receives calls from customers asking about their accounts, while agents also make calls to customers to offer new services.\nWhat does this situation show about inbound and outbound calls?",
    [
      "Inbound calls are made to customers, while outbound calls are received from customers.",
      "Inbound calls are received from customers, while outbound calls are made to customers.",
      "Inbound calls focus on selling services, while outbound calls focus on customer complaints.",
      "Inbound calls focus on customer records, while outbound calls focus on technical concerns.",
    ],
    1,
    "Inbound calls are received from customers. Outbound calls are made by agents to customers.",
  ),
  // 11
  item(
    "During a contact center shift, Carlo receives a call from a customer who wants to know why a recent order has not arrived.\nBased on the rule for identifying call types, what should Carlo do?",
    [
      "Treat the interaction as an outbound call because an order is involved.",
      "Treat the interaction as an outbound call because an agent handles it.",
      "Treat the interaction as an inbound call because the customer initiated it.",
      "Treat the interaction as an internal call because the agent checks an account.",
    ],
    2,
    "The customer called Carlo, so it is an inbound call. Who starts the call decides the type.",
  ),
  // 12
  item(
    "A contact center supervisor reviews the following activities:\nAgent A: Receives customer calls about account balances, billing concerns, and service problems.\nAgent B: Calls selected customers to introduce new services and follow up on previous inquiries.\nThe supervisor wants to classify the calls according to who initiates the communication. Which conclusion is best supported by the information?",
    [
      "Agent A handles outbound calls, while Agent B handles inbound calls.",
      "Agent A handles inbound calls, while Agent B handles outbound calls.",
      "Both agents handle inbound calls because both communicate with customers.",
      "Both agents handle outbound calls because both interactions involve company services.",
    ],
    1,
    "Agent A receives calls (inbound). Agent B makes calls (outbound).",
  ),
  // 13
  item(
    "Which of the following is a common responsibility of a Contact Center employee?",
    [
      "Designing products for the company",
      "Repairing equipment in the workplace",
      "Assisting customers with their concerns",
      "Preparing financial reports for management",
    ],
    2,
    "A contact center employee's main job is helping customers with their concerns.",
  ),
  // 14
  item(
    "Which task is commonly performed by a Contact Center employee during a customer interaction?",
    [
      "Recording customer information accurately",
      "Creating promotional materials for customers",
      "Developing software applications for customers",
      "Installing communication equipment for customers",
    ],
    0,
    "Agents record customer information correctly during every interaction.",
  ),
  // 15
  item(
    "Ana is a contact center employee. She must verify customer information before discussing account details.\nWhy is this procedure important?",
    [
      "To ensure that the agent follows the required call handling process",
      "To confirm that the customer receives complete account information",
      "To help the agent identify the customer's preferred communication method",
      "To prevent unauthorized persons from accessing private account information",
    ],
    3,
    "Verifying the customer keeps private account information safe from other people.",
  ),
  // 16
  item(
    "During a call, a customer becomes angry because a product arrived late.\nWhich response best demonstrates the contact center employee's responsibility?",
    [
      "“I understand your concern. Let me transfer you to another available agent.”",
      "“I apologize for the inconvenience. Please wait until our team provides an update.”",
      "“I understand the delay is frustrating. You will need to contact the delivery team yourself.”",
      "“I understand your concern. Let me check the delivery status and see how I can assist you.”",
    ],
    3,
    "The best reply shows understanding AND takes action: checking the delivery status to help.",
  ),
  // 17
  item(
    "Which skill is important for a Contact Center employee when communicating with customers?",
    [
      "Mechanical repair skills",
      "Agricultural production skills",
      "Effective communication skills",
      "Advanced comprehension skills",
    ],
    2,
    "Effective communication is the key skill when talking with customers.",
  ),
  // 18
  item(
    "Which attribute helps a Contact Center employee remain calm when dealing with an upset customer?",
    ["Patience", "Curiosity", "Creativity", "Competitiveness"],
    0,
    "Patience helps an agent stay calm with an upset customer.",
  ),
  // 19
  item(
    "During a customer call, an agent listens carefully to the customer's explanation, asks relevant questions, and confirms the details before providing a solution.\nWhy is active listening important in this situation?",
    [
      "It allows the employee to finish the conversation more quickly.",
      "It enables the employee to avoid asking questions during the call.",
      "It helps the employee transfer difficult concerns to another agent.",
      "It helps the employee understand the customer's concern accurately.",
    ],
    3,
    "Active listening helps the agent understand the customer's concern correctly.",
  ),
  // 20
  item(
    "A customer becomes angry after receiving an incorrect bill. The customer raises their voice while explaining the problem.\nAs the assigned agent, what should you do to handle the situation professionally?",
    [
      "Ask the customer to call again when they are ready to speak calmly.",
      "Transfer the call immediately without checking the customer's concern.",
      "Listen patiently, clarify the concern, and explain the appropriate solution.",
      "End the call and wait for another agent to handle the customer's complaint.",
    ],
    2,
    "Stay professional: listen patiently, clarify the concern and explain the solution.",
  ),
  // 21
  item(
    "A customer contacts a company to ask about an incorrect charge on the monthly bill.\nWhich contact center service best addresses the customer's concern?",
    [
      "Order processing, because it records requests for products and services.",
      "Outbound sales, because it contacts customers about products and services.",
      "Technical support, because it handles problems involving computer systems.",
      "Customer service, because it handles customer concerns and account inquiries.",
    ],
    3,
    "A question about a charge on the bill is an account concern, so Customer Service handles it.",
  ),
  // 22
  item(
    "A company contacts selected customers to introduce a new mobile plan and encourage them to subscribe.\nWhat type of contact center service is being provided?",
    [
      "Order processing, because it records requests for products and services.",
      "Outbound sales, because it contacts customers about products and services.",
      "Technical support, because it handles problems involving computer systems.",
      "Customer service, because it handles customer concerns and account inquiries.",
    ],
    1,
    "Calling customers to offer a new plan is Outbound Sales.",
  ),
  // 23
  item(
    "A customer cannot log in to an online account and needs assistance in identifying the cause of the problem.\nWhich service would best address the customer's needs?",
    [
      "Order processing, because it records requests for products and services.",
      "Outbound sales, because it contacts customers about products and services.",
      "Technical support, because it handles problems involving computer systems.",
      "Customer service, because it handles customer concerns and account inquiries.",
    ],
    2,
    "A login problem is a technical problem, so Technical Support handles it.",
  ),
  // 24
  item(
    "A customer calls a telecommunications company because their internet connection suddenly stops working. The agent checks the account and guides the customer through troubleshooting steps.\nWhich service should the agent provide?",
    [
      "Customer service, because the customer needs information about the company",
      "Order processing, because the customer's service information must be checked.",
      "Technical support, because the customer needs help resolving a service problem.",
      "Outbound sales, because the agent may offer additional products to the customer.",
    ],
    2,
    "Internet that stopped working is a service problem, so the agent gives Technical Support.",
  ),
  // 25
  item(
    "A contact center wants to develop a new service for customers who frequently experience problems accessing their online accounts.\nWhich service plan would best address this need?",
    [
      "A service that records customer orders and tracks product requests",
      "A service that contacts customers to promote additional products and services",
      "A service that collects customer feedback but does not provide technical assistance",
      "A service that provides account-access assistance, troubleshooting, and guidance for resolving technical problems",
    ],
    3,
    "Customers with account-access problems need troubleshooting and guidance: a technical support service.",
  ),
  // 26
  item(
    "Which phone etiquette should an agent use when answering a customer call?",
    [
      "Ask the customer to explain the concern quickly.",
      "Tell the customer to wait before giving assistance.",
      "Greet the customer and introduce yourself politely.",
      "Transfer the customer before identifying the concern.",
    ],
    2,
    "Good phone etiquette starts with a polite greeting and introducing yourself.",
  ),
  // 27
  item(
    "During a customer call, an agent listens carefully, avoids interrupting, and repeats important details to confirm the customer's concern.\nWhat does this behavior demonstrate?",
    [
      "It demonstrates active listening and professional phone etiquette.",
      "It demonstrates efficient call handling and faster customer service.",
      "It demonstrates proper call transfer and effective account management.",
      "It demonstrates accurate record keeping and complete customer verification.",
    ],
    0,
    "Listening without interrupting and repeating details to confirm is active listening and good etiquette.",
  ),
  // 28
  item(
    "A customer’s concern has been resolved, and the agent has confirmed that no further assistance is needed.\nBased on proper phone etiquette, what should the agent say before ending the call?",
    [
      "“Thank you for calling. Goodbye for now.”",
      "“Your concern is resolved. Goodbye for now.”",
      "“Your concern has been handled. Please call us again.”",
      "“Thank you for calling. Is there anything else I can assist you with?”",
    ],
    3,
    "Before ending, thank the customer and ask if there is anything else you can help with.",
  ),
  // 29
  item(
    "A contact center is developing a phone etiquette guide for new agents.\nWhich guideline should be included to promote professional call handling?",
    [
      "End calls efficiently and allow customers to call again.",
      "Greet callers politely and confirm their concerns carefully.",
      "Answer calls quickly and transfer concerns when necessary.",
      "Provide information immediately and limit unnecessary questions.",
    ],
    1,
    "Greeting politely and confirming concerns carefully makes call handling professional.",
  ),
  // 30
  item(
    "A supervisor reviews an agent’s Average Handling Time or AHT.\nWhat does AHT usually measure?",
    [
      "The total salary of agents",
      "The number of employees absent",
      "The number of computers in the office",
      "The average time spent handling a customer interaction",
    ],
    3,
    "AHT (Average Handling Time) measures the average time spent on a customer interaction.",
  ),
  // 31
  item(
    "A contact center supervisor wants to know how effectively agents resolve customer concerns without requiring another call.\nWhich metric would provide this information?",
    [
      "First Call Resolution",
      "Average Handling Time",
      "Call Abandonment Rate",
      "Employee Attendance Rate",
    ],
    0,
    "FCR (First Call Resolution) shows if the concern was solved on the first call, with no need to call again.",
  ),
  // 32
  item(
    "A supervisor wants to reduce the amount of time agents spend handling each customer interaction while maintaining good service.\nWhich action should the supervisor take to monitor this goal?",
    [
      "Survey customers about their satisfaction after completing each call.",
      "Count the number of customers who end calls before being assisted.",
      "Track the average time agents spend handling customer interactions.",
      "Record the number of customer concerns resolved during the first call.",
    ],
    2,
    "To reduce handling time, track AHT: the average time agents spend on each interaction.",
  ),
  // 33
  item(
    "Which practice is an example of accurate communication when handling a customer interaction?",
    [
      "Providing clear and correct information",
      "Providing quick but unverified information",
      "Providing brief and incomplete information",
      "Providing information using unfamiliar terms without explanation",
    ],
    0,
    "Accurate communication means giving clear and correct information.",
  ),
  // 34
  item(
    "Why should an agent use accurate and fluent communication when handling customer interactions?",
    [
      "It helps customers understand information and instructions clearly.",
      "It helps agents complete customer interactions with fewer questions.",
      "It helps agents provide responses without checking customer information.",
      "It helps customers accept the information without requesting clarification.",
    ],
    0,
    "Accurate, fluent communication helps customers understand information and instructions clearly.",
  ),
  // 35
  item(
    "An agent receives an inbound call from a customer asking about an incorrect account charge. The agent is unsure about the information displayed on the screen.\nWhat should the agent do?",
    [
      "Verify the account details before explaining the charge.",
      "Explain the charge based on information from a previous call.",
      "Provide an estimated answer to avoid keeping the customer waiting.",
      "Transfer the customer immediately without checking the account details.",
    ],
    0,
    "When unsure, verify the account details first before explaining.",
  ),
  // 36
  item(
    "An agent receives an inbound call from a customer questioning an incorrect charge on the account. The agent is unsure about the information displayed on the screen.\nWhich response would best demonstrate accurate and fluent communication while the agent verifies the account information?",
    [
      "“The charge is probably from your previous transaction.”",
      "“I think the charge is correct, but I am not completely sure.”",
      "“I cannot see the information clearly, so you will need to call again later.”",
      "“I want to make sure I provide you with accurate information. May I verify your account details first before I explain the charge?”",
    ],
    3,
    "The best reply tells the customer you want to be accurate and asks to verify first.",
  ),
  // 37
  item(
    "A contact center in Davao handles calls from customers in the Philippines using Filipino and English.\nWhat type of account is most likely described?",
    [
      "Local account",
      "Airline account only",
      "International account",
      "Emergency account only",
    ],
    0,
    "Customers in the Philippines, using Filipino and English: a local account.",
  ),
  // 38
  item(
    "A contact center in the Philippines assists customers from the United States and follows U.S. time zones.\nWhat type of account is most likely described?",
    [
      "Local account",
      "Personal account",
      "International account",
      "Internal school account",
    ],
    2,
    "Customers in the United States, following U.S. time zones: an international account.",
  ),
  // 39
  item(
    "A contact center in Davao receives calls from customers based in different cities across the Philippines. The agents assist them using Filipino and English.\nWhat type of account is being handled?",
    [
      "Local account",
      "International account",
      "Technical support account",
      "Specialized service account",
    ],
    0,
    "Customers from cities across the Philippines: a local account.",
  ),
  // 40
  item(
    "A contact center supervisor is reviewing two accounts handled by agents in the Philippines. Account A serves customers from different regions within the Philippines, while Account B serves customers from the United States and follows the client's communication and service standards.\nWhich analysis correctly distinguishes the two accounts?",
    [
      "Account A is local, while Account B is international because their customers are from different countries.",
      "Account A is international, while Account B is local because both accounts are handled by Philippine agents.",
      "Both accounts are local because the contact center and its employees are located in the Philippines.",
      "Both accounts are international because the agents follow established communication and service procedures.",
    ],
    0,
    "Account A serves Philippine customers (local). Account B serves U.S. customers (international).",
  ),
  // 41
  item(
    "After assisting a customer, an agent records the concern, actions taken, and outcome in the company system.\nWhy is this documentation important?",
    [
      "It provides information for organizing daily agent tasks.",
      "It provides records for follow-up and continued service.",
      "It provides notes for monitoring agent work performance.",
      "It provides details for reviewing customer service procedures",
    ],
    1,
    "Notes on the concern, actions and outcome help with follow-up and continued service.",
  ),
  // 42
  item(
    "A good call flow ends with confirmation and closing.\nWhy is confirmation important?",
    [
      "It checks whether the concern was resolved or more help is needed.",
      "It checks whether the agent recorded the details before ending the call.",
      "It checks whether the customer followed the required steps during the call.",
      "It checks whether the customer understood the information and instructions.",
    ],
    0,
    "Confirmation checks if the concern was solved or if the customer needs more help.",
  ),
  // 43
  item(
    "A newly hired contact center agent is handling a customer call for the first time. The agent needs to follow the proper call-handling procedure from the beginning of the interaction until the call ends.\nWhich sequence should the agent follow?",
    [
      "Greet, verify, listen, resolve, confirm, close",
      "Verify, greet, resolve, listen, confirm, close",
      "Greet, listen, close, verify, resolve, confirm",
      "Listen, verify, resolve, greet, close, confirm",
    ],
    0,
    "The proper call flow: greet, verify, listen, resolve, confirm, close.",
  ),
  // 44
  item(
    "During a customer call, an agent is asked about a policy that is not covered in the agent’s available information.\nWhat should the agent do to provide accurate and professional assistance?",
    [
      "Provide an answer based on personal experience to avoid delays.",
      "Tell the customer the information is unavailable and end the call.",
      "Ask the customer to explain the policy and decide which answer is correct.",
      "Place the customer on hold or escalate the concern according to procedure.",
    ],
    3,
    "If you don't have the information, place the customer on hold or escalate, following the procedure.",
  ),
  // 45
  item(
    "A class will conduct a simulated contact center activity where learners take turns as agents and customers. The teacher wants the simulation to practice proper call handling while using performance metrics.\nWhich simulation plan would best meet the objective?",
    [
      "Assign agent roles, follow prepared scripts, and assess attendance and task completion.",
      "Assign different roles, perform sample calls, and assess the number of completed activities.",
      "Assign agent and customer roles, follow a call flow, and assess AHT, FCR, and call quality.",
      "Assign customer roles, practice conversations, and assess speaking speed and number of calls.",
    ],
    2,
    "A good simulation uses agent and customer roles, a call flow, and real metrics: AHT, FCR and call quality.",
  ),
  // 46
  item(
    "Which step usually comes first when an agent begins a customer call?",
    [
      "Greet the customer politely.",
      "Confirm the provided solution.",
      "Close the customer interaction.",
      "Resolve the customer's concern.",
    ],
    0,
    "Every call starts with a polite greeting.",
  ),
  // 47
  item(
    "During a call, an agent verifies the customer's identity before discussing account information.\nWhy is this step important?",
    [
      "It allows the agent to transfer the call more efficiently.",
      "It allows the agent to shorten the customer interaction.",
      "It protects customer information and account security.",
      "It helps the agent prepare the customer's account history.",
    ],
    2,
    "Verifying identity protects customer information and account security.",
  ),
  // 48
  item(
    "A customer contacts an agent about a missing payment. The agent has already greeted the customer and verified the account.\nWhat should the agent do next to follow the proper call flow?",
    [
      "Close the call after confirming the customer's identity.",
      "Listen carefully to understand the customer's concern.",
      "Provide a solution before asking about the missing payment.",
      "Transfer the customer before identifying the payment concern.",
    ],
    1,
    "After greeting and verifying, listen carefully to understand the concern.",
  ),
  // 49
  item(
    "An agent follows this call flow: greet the customer, verify account details, listen to the concern, provide a solution, confirm the resolution, and close the call.\nWhy is this sequence appropriate?",
    [
      "Each step follows a logical order for handling the concern.",
      "Each step allows the agent to reduce the number of questions asked.",
      "Each step allows the agent to transfer difficult concerns more quickly.",
      "Each step helps the agent complete the call without customer feedback.",
    ],
    0,
    "The call flow follows a logical order: each step leads to the next.",
  ),
  // 50
  item(
    "A Contact Center is designing a call-flow guide for new agents who will handle customer complaints about incorrect billing. The guide should provide a logical sequence, include customer verification, allow the agent to listen and probe the concern, provide a resolution, confirm the resolution, and close the interaction professionally.\nWhich proposed guide would be the best design for the training team to adopt?",
    [
      "Listen to the concern → provide a resolution → greet the customer → verify the account → confirm the resolution → close the call.",
      "Greet the customer → provide a resolution → verify the account → listen to the concern → close the call → confirm the resolution.",
      "Verify the account → close the call → greet the customer → listen to the concern → provide a resolution → confirm the resolution.",
      "Greet the customer → verify the account → listen and probe the concern → provide a resolution → confirm the resolution → close professionally.",
    ],
    3,
    "The best guide follows the logical flow: greet, verify, listen and probe, resolve, confirm, close.",
  ),
];

export const PROGRAMMING_REVIEWER: QuizItem[] = [
  // 1
  item(
    "Which of the following is a current trend in computer programming?",
    [
      "Paper-based software testing",
      "Manual typewriter programming",
      "Cloud-based application development",
      "Eliminating the use of programming languages",
    ],
    2,
    "Cloud-based application development is a current trend in programming.",
  ),
  // 2
  item(
    "A learner wants to pursue a career in computer programming.\nWhich situation best demonstrates the importance of programming skills in today's workplace?",
    [
      "A programmer focuses only on typing documents and organizing files.",
      "A programmer avoids learning new technologies after mastering one language.",
      "A programmer uses coding skills to develop and maintain software applications.",
      "A programmer depends entirely on others to identify and solve coding problems.",
    ],
    2,
    "Programmers use coding skills to build and maintain software applications.",
  ),
  // 3
  item(
    "A small business plans to hire a programmer to develop an online ordering system. Four applicants have different qualifications.\nWhich applicant would be the BEST choice?",
    [
      "Dan has basic computer skills and prefers to work only with familiar software.",
      "Ana knows one programming language but avoids teamwork and problem-solving tasks.",
      "Ben has strong communication skills but has limited knowledge of programming and databases.",
      "Carla has programming, database, problem-solving, and communication skills and keeps learning new technologies.",
    ],
    3,
    "Carla has the programming, database, problem-solving and communication skills the job needs, and keeps learning.",
  ),
  // 4
  item(
    "Which practice is recommended for proper computer ergonomics?",
    [
      "Placing the keyboard far beyond comfortable reach",
      "Sitting with the monitor at an appropriate eye level",
      "Using the computer continuously without taking breaks",
      "Bending the neck continuously while using the computer",
    ],
    1,
    "Keep the monitor at eye level so your neck stays comfortable.",
  ),
  // 5
  item(
    "A programmer is developing an urgent software project and spends long hours coding. After several days, the programmer experiences neck strain, wrist discomfort, and difficulty maintaining focus.\nWhich action would BEST address the problem while allowing the programmer to continue working effectively?",
    [
      "Work longer hours to finish the project before making any adjustments.",
      "Continue using the same workstation but take one long break only after completing the entire project.",
      "Increase the monitor brightness and move the keyboard closer without changing the sitting position.",
      "Adjust the workstation for proper posture, position the monitor and keyboard correctly, and take short regular breaks.",
    ],
    3,
    "Fix the workstation (posture, monitor, keyboard) and take short regular breaks.",
  ),
  // 6
  item(
    "Which HTML component provides additional information about an element and is usually written inside the opening tag?",
    ["Content", "Element", "Attribute", "Structure"],
    2,
    "An attribute gives extra information about an element and is written inside the opening tag.",
  ),
  // 7
  item(
    'A learner examines the HTML code <p class="intro">Welcome!</p>.\nWhich statement correctly explains the parts of the code?',
    [
      "<p> is an attribute, class is an element, and Welcome! is the structure.",
      '<p> is the element, class="intro" is an attribute, and Welcome! is the content.',
      '<p> is the structure, class="intro" is the content, and Welcome! is an attribute.',
      '<p> is the content, class="intro" is the structure, and Welcome! is the element.',
    ],
    1,
    '<p> is the element, class="intro" is the attribute, and Welcome! is the content.',
  ),
  // 8
  item(
    "Which tool is commonly used to write and edit HTML code when creating an HTML document?",
    ["HTML editor", "Media player", "Image viewer", "File compressor"],
    0,
    "An HTML editor (like VS Code or Notepad++) is used to write and edit HTML code.",
  ),
  // 9
  item(
    "A learner creates an HTML document using an HTML editor. After opening the file in a web browser, the heading does not appear as intended. The learner checks the code and notices that the opening <h1> tag is present, but the closing </h1> tag is missing.\nWhat should the learner analyze first to correct the problem?",
    [
      "The internet connection used to open the HTML file",
      "The computer's screen resolution and display settings",
      "The HTML code for missing or incorrectly written tags",
      "The amount of storage space available on the computer",
    ],
    2,
    "A display problem in the page usually comes from the code: check for missing or wrong tags.",
  ),
  // 10
  item(
    "Which file extension is commonly used when saving a document containing HTML code?",
    [".jpg", ".mp3", ".html", ".xlsx"],
    2,
    "HTML files are saved with the .html extension.",
  ),
  // 11
  item(
    "Why is an HTML editor useful when creating an HTML document?",
    [
      "It converts all HTML files into image files for display.",
      "It automatically connects the computer to the internet.",
      "It replaces the need to use HTML tags when creating a webpage.",
      "It helps the user write and organize HTML code more efficiently.",
    ],
    3,
    "An HTML editor helps you write and organize your code more easily.",
  ),
  // 12
  item(
    "Lina is creating a simple webpage using an HTML editor. She wants the text “My School” to appear as the main heading when she opens the file in a browser.\nWhich code should she enter in the HTML editor?",
    [
      "<b>My School</b>",
      "<p>My School</p>",
      "<h1>My School</h1>",
      "<title>My School</title>",
    ],
    2,
    "<h1> makes the main heading. <title> only shows on the browser tab.",
  ),
  // 13
  item(
    "Which HTML element is used to embed an audio file in a webpage?",
    ["<audio>", "<music>", "<sound>", "<voice>"],
    0,
    "The <audio> element puts a sound file on a web page.",
  ),
  // 14
  item(
    "A learner is creating a webpage that contains a video tutorial. The video file is correctly linked, but visitors cannot see the video controls, such as play and pause.\nWhich change would BEST improve the webpage?",
    [
      "Change the video file extension to .html.",
      "Add the href attribute to the <video> element.",
      "Replace the <video> element with a <p> element.",
      "Add the controls attribute to the <video> element.",
    ],
    3,
    "The controls attribute shows the play and pause buttons on a video.",
  ),
  // 15
  item(
    "A learner is creating a webpage for a school project and wants visitors to watch a video directly on the page.\nWhich HTML code should the learner use?",
    [
      '<image src="school.mp4" controls>',
      '<video href="school.mp4"></video>',
      '<audio controls><source src="school.mp4" type="audio/mp4"></audio>',
      '<video controls><source src="school.mp4" type="video/mp4"></video>',
    ],
    3,
    "Use <video controls> with a <source> of type video/mp4 to show a video on the page.",
  ),
  // 16
  item(
    "Which HTML tag is used to create an unordered list?",
    ["<li>", "<ol>", "<ul>", "<list>"],
    2,
    "<ul> makes an unordered (bulleted) list.",
  ),
  // 17
  item(
    "A learner wants to display a list of school subjects without numbering them.\nWhich HTML structure would BEST meet the requirement?",
    [
      "<list><p>Math</p><p>Science</p></list>",
      "<li><ul>Math</ul><ul>Science</ul></li>",
      "<ol><li>Math</li><li>Science</li></ol>",
      "<ul><li>Math</li><li>Science</li></ul>",
    ],
    3,
    "No numbers means an unordered list: <ul> with <li> items.",
  ),
  // 18
  item(
    "A learner is creating a webpage showing the steps for installing an operating system.\nSince the steps must appear in the correct sequence, which HTML code should the learner use?",
    [
      "<li><ol>Prepare USB</ol><ol>Boot the computer</ol></li>",
      "<ol><li>Prepare USB</li><li>Boot the computer</li><li>Install OS</li></ol>",
      "<ul><li>Prepare USB</li><li>Boot the computer</li><li>Install OS</li></ul>",
      "<list><li>Prepare USB</li><li>Boot the computer</li><li>Install OS</li></list>",
    ],
    1,
    "Steps in order need numbers, so use an ordered list: <ol> with <li> items.",
  ),
  // 19
  item(
    "Which HTML tag is used to create a row in a table?",
    ["<td>", "<th>", "<tr>", "<table>"],
    2,
    "<tr> means table row.",
  ),
  // 20
  item(
    "A learner wants to create a table showing students' names and scores. Which HTML tag should be used for the headings “Name” and “Score” to identify them as column headings?",
    ["<td>", "<th>", "<tr>", "<caption>"],
    1,
    "<th> makes a table heading cell.",
  ),
  // 21
  item(
    "A learner needs to create a webpage table with two columns: “Subject” and “Grade.”\nWhich code correctly creates the table structure?",
    [
      "<table><li>Subject</li><li>Grade</li></table>",
      "<tr><table><th>Subject</th><th>Grade</th></table></tr>",
      "<table><td><tr>Subject</tr><tr>Grade</tr></td></table>",
      "<table><tr><th>Subject</th><th>Grade</th></tr></table>",
    ],
    3,
    "A table holds rows (<tr>), and a row holds heading cells (<th>).",
  ),
  // 22
  item(
    "A learner creates a table to display the results of a class activity. The table contains several rows, but the column headings are difficult to identify because they are formatted like ordinary data.\nWhich revision would BEST improve the table's structure and readability?",
    [
      "Replace all <td> elements with <p> elements.",
      "Remove the <tr> elements so the information appears closer together.",
      "Place all information inside one <td> element to reduce the number of cells.",
      "Use <th> elements for the column headings and <td> elements for the data.",
    ],
    3,
    "Use <th> for column headings and <td> for the data, so the headings stand out.",
  ),
  // 23
  item(
    "Which HTML element is used to create a form that allows users to enter and submit information?",
    ["<form>", "<input>", "<label>", "<button>"],
    0,
    "<form> holds the fields where users enter and submit information.",
  ),
  // 24
  item(
    "A learner is creating a registration form and needs a field where users can enter their email address.\nWhich option BEST explains how the field should be created?",
    [
      "Use <select> because users must choose an email address from a list.",
      "Use <textarea> because email addresses always require multiple lines.",
      'Use <input type="email"> because it is designed for entering an email address.',
      'Use <input type="text"> because all form information must use the same input type.',
    ],
    2,
    '<input type="email"> is made for typing an email address.',
  ),
  // 25
  item(
    "A learner creates a school registration form with fields for a student's name, age, email address, and gender. After testing the form, the learner notices that the gender field allows users to enter any text, making the responses inconsistent.\nWhich change would BEST address the problem?",
    [
      'Replace all form fields with <input type="text"> to make the form uniform.',
      "Change the gender field to a <textarea> so learners can provide longer responses",
      "Remove the gender field because HTML forms should contain only text-based inputs.",
      "Use a <select> element with appropriate choices so users can select one available option",
    ],
    3,
    "A <select> list lets users pick one of the given choices, so the answers stay consistent.",
  ),
  // 26
  item(
    "Which HTML element is commonly used to create a hyperlink to another webpage, email address, image, or other resource?",
    ["<a>", "<url>", "<link>", "<href>"],
    0,
    "The <a> (anchor) element makes a hyperlink.",
  ),
  // 27
  item(
    "A learner is creating a school webpage. The learner wants an image to act as a clickable link that opens the school's official website in a new browser tab.\nWhich code BEST accomplishes this task?",
    [
      '<a src="school.jpg" href="https://school.edu">School</a>',
      '<img href="https://school.edu" target="_blank" src="school.jpg">',
      '<image link="https://school.edu" src="school.jpg" target="_blank">',
      '<a href="https://school.edu" target="_blank"><img src="school.jpg" alt="School"></a>',
    ],
    3,
    'Put the <img> inside <a href=...>, and target="_blank" opens it in a new tab.',
  ),
  // 28
  item(
    "Which language is primarily used to create the structure and content of a webpage?",
    ["SQL", "CSS", "HTML", "Python"],
    2,
    "HTML builds the structure and content of a web page.",
  ),
  // 29
  item(
    "A learner is tasked with developing a simple school website. The website must contain a school logo, navigation links, an announcement section, and contact information.\nWhich approach would BEST help the learner organize the website?",
    [
      "Place all website content in one long section without clear headings.",
      "Add animations and visual effects first before arranging the website content.",
      "Use images for all website content instead of organizing it with HTML elements.",
      "Use HTML elements to arrange related content into clear and organized sections.",
    ],
    3,
    "Use HTML elements to put related content into clear sections.",
  ),
  // 30
  item(
    "A learner is asked to create a website for a school club. The website should introduce the club, display its activities, provide navigation to different sections, and allow visitors to contact the club.\nWhich plan BEST demonstrates an effective website design?",
    [
      "Create one page containing only the club name and several unrelated images.",
      "Place all content in large blocks of text and use different font sizes without organizing the information.",
      "Create pages or sections for the introduction, activities, and contact information, then connect them using clear navigation links.",
      "Create many pages with the same content and no links between them.",
    ],
    2,
    "A good website has sections for each topic, connected with clear navigation links.",
  ),
  // 31
  item(
    "Which of the following is the correct syntax for applying a CSS rule?",
    [
      "selector [property: value]",
      "selector (property = value)",
      "selector { property: value; }",
      "selector <property = value>",
    ],
    2,
    "A CSS rule is written as selector { property: value; }",
  ),
  // 32
  item(
    "A learner wants to apply the same text color to all paragraphs on a webpage.\nWhich CSS selector should the learner use?",
    ["p", "*p", "#p", ".p"],
    0,
    "The selector p styles every paragraph.",
  ),
  // 33
  item(
    "Which CSS property is used to change the color of text on a webpage?",
    ["color", "font-style", "text-align", "background-color"],
    0,
    "The color property changes the text color.",
  ),
  // 34
  item(
    "A learner wants to make the background of a webpage light blue.\nWhich CSS property should be used?",
    ["color", "font-color", "text-background", "background-color"],
    3,
    "background-color changes the background of the page.",
  ),
  // 35
  item(
    "A learner wants the heading “Welcome to Our School” to appear in Arial font, blue, and centered on the webpage.\nWhich CSS rule will BEST achieve this?",
    [
      "h1 { font: blue; color: Arial; align: center; }",
      "h1 { font-family: Arial; color: blue; text-align: center; }",
      "h1 { text-family: Arial; font-color: blue; position: center; }",
      "h1 { font-style: Arial; background: blue; text-position: center; }",
    ],
    1,
    "font-family sets the font, color sets the text color, and text-align: center centers it.",
  ),
  // 36
  item(
    "Which CSS property is used to create a border around an HTML element?",
    ["border", "margin", "spacing", "padding"],
    0,
    "The border property draws a border around an element.",
  ),
  // 37
  item(
    "A learner wants to create a box with a 2-pixel solid border and add 10 pixels of space inside the box between the content and the border.\nWhich CSS rule should the learner use?",
    [
      "border: 10px solid; margin: 2px;",
      "border: 2px solid; padding: 10px;",
      "margin: 2px solid; padding: 10px;",
      "padding: 2px solid; border: 10px;",
    ],
    1,
    "border: 2px solid; makes the border, and padding: 10px; adds space inside it.",
  ),
  // 38
  item(
    "Which CSS pseudo-class is commonly used to style a link when the mouse pointer is placed over it?",
    [":link", ":click", ":hover", ":active"],
    2,
    "The :hover pseudo-class styles a link when the mouse is over it.",
  ),
  // 39
  item(
    "A learner wants all table borders to appear as a single border instead of separate borders around each cell.\nWhich CSS rule should the learner apply?",
    [
      "table { border: single; }",
      "table { border-spacing: 0; }",
      "table { border-style: single; }",
      "table { border-collapse: collapse; }",
    ],
    3,
    "border-collapse: collapse; joins the cell borders into single borders.",
  ),
  // 40
  item(
    "Which CSS property is used to specify the duration of a transition effect?",
    [
      "transition-style",
      "animation-name",
      "animation-delay",
      "transition-duration",
    ],
    3,
    "transition-duration sets how long the transition takes.",
  ),
  // 41
  item(
    "A learner adds a CSS transition to a button so that its background color changes gradually when the mouse pointer moves over it.\nWhat is the main purpose of the transition?",
    [
      "To make the button disappear",
      "To automatically create a new button",
      "To prevent the button from changing color",
      "To make the color change happen gradually",
    ],
    3,
    "A transition makes the color change happen slowly and smoothly.",
  ),
  // 42
  item(
    "A learner wants a button to smoothly increase its size when the mouse pointer moves over it.\nWhich CSS code would BEST achieve this effect?",
    [
      "button { transform: hover; transition: scale; }",
      "button:hover { font-size: none; } button { animation: stop; }",
      "button:hover { transition: none; } button { transform: stop; }",
      "button:hover { transform: scale(1.2); } button { transition: transform 0.3s; }",
    ],
    3,
    "transform: scale(1.2) on hover makes the button bigger, and transition makes it smooth.",
  ),
  // 43
  item(
    "Which part of the CSS box model creates space inside the border around the content?",
    [
      "The outer margin",
      "The main content",
      "The inner padding",
      "The visible borders",
    ],
    2,
    "Padding is the space inside the border, around the content.",
  ),
  // 44
  item(
    "A learner wants a paragraph to have 20px of space inside the border and 30px of space outside the border.\nWhich CSS rule should the learner use?",
    [
      "border: 20px; padding: 30px;",
      "margin: 20px; padding: 30px;",
      "padding: 20px; margin: 30px;",
      "padding: 30px; border: 20px;",
    ],
    2,
    "padding is the space inside the border (20px). margin is the space outside (30px).",
  ),
  // 45
  item(
    "Which CSS property is used to add a shadow around an element?",
    ["box-shadow", "drop-shadow", "text-shadow", "element-shadow"],
    0,
    "box-shadow adds a shadow around an element's box.",
  ),
  // 46
  item(
    "A learner wants a box to move 20 pixels to the right when the mouse pointer is placed over it.\nWhich CSS rule should the learner use?",
    [
      "box-shadow: moveX(20px);",
      "transform: moveX(20px);",
      "transform: translateX(20px);",
      "box-shadow: translateX(20px);",
    ],
    2,
    "transform: translateX(20px); moves the box 20 pixels to the right.",
  ),
  // 47
  item(
    "Which HTML element is commonly used to create a clickable button on a webpage?",
    ["<button>", "<footer>", "<header>", "<section>"],
    0,
    "The <button> element makes a clickable button.",
  ),
  // 48
  item(
    "A website has buttons that change color when the user moves the mouse pointer over them.\nWhy does this feature make the website interactive?",
    [
      "It increases the page size",
      "It changes the file format",
      "It responds to user actions",
      "It removes the page content",
    ],
    2,
    "The color change responds to what the user does, so the website is interactive.",
  ),
  // 49
  item(
    "A school wants a website where learners can view announcements and click a button to display additional information without leaving the page.\nWhich approach would BEST meet the requirement?",
    [
      "Use different fonts for each announcement",
      "Use only images to display the announcements",
      "Add more paragraphs to make the page longer",
      "Use JavaScript to show and hide the information",
    ],
    3,
    "JavaScript can show and hide information without leaving the page.",
  ),
  // 50
  item(
    "A learner is designing an interactive school website. The website should include a navigation menu, an image gallery, a contact form, and buttons that respond to user actions.\nWhich plan would BEST help the learner create the website?",
    [
      "Use images for all content and avoid buttons and forms",
      "Use only CSS and place all website information in one section",
      "Use only HTML and add all content without interactive features",
      "Combine HTML, CSS, and JavaScript for structure, design, and interaction",
    ],
    3,
    "HTML gives the structure, CSS the design, and JavaScript the interaction.",
  ),
];

/** The course's Reviewer items, or null when it has none. */
/** Every Reviewer/Exam set by course kind (see examKindOf). */
const SETS: Record<string, QuizItem[]> = {
  TEL: TELECOM_REVIEWER,
  CP: PROGRAMMING_REVIEWER,
  MATH10: MATH10_EXAM,
  SCI10: SCIENCE10_EXAM,
  ENG10: ENGLISH10_EXAM,
  FIL10: FILIPINO10_EXAM,
  AP10: AP10_EXAM,
  MAPEH10: MAPEH10_EXAM,
  VE10: VALUES10_EXAM,
  ...GRADE7_EXAMS,
  ...GRADE8_EXAMS,
  ...GRADE9_EXAMS,
  ...TLE9_EXAMS,
  ...TLE10_EXAMS,
  // One-term sectors serve Grade 9 or 10; SHS electives Grade 11 or 12.
  ...Object.fromEntries(
    Object.entries(TLE_SECTOR_EXAMS).flatMap(([s, items]) => [
      [`TLE9-${s}`, items],
      [`TLE10-${s}`, items],
    ]),
  ),
  ...Object.fromEntries(
    Object.entries(TLE_SHS_EXAMS).flatMap(([s, items]) => [
      [`TLE11-${s}`, items],
      [`TLE12-${s}`, items],
    ]),
  ),
};

export function reviewerForCourse(courseCode: string): QuizItem[] | null {
  const kind = examKindOf(courseCode);
  return kind ? (SETS[kind] ?? null) : null;
}
