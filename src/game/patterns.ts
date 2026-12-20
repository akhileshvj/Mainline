import type { Level } from './levels'

export const PATTERN_LEVELS: Level[] = [
  {
    id: 'one-job', line: 'objects', station: 'One job each', concept: 'Single responsibility',
    clue: 'A class should have only one reason to change.',
    story: 'Your Invoice class adds up totals, draws the PDF and saves to the database. Design wants a new logo, and somehow that change broke the tax calculation.',
    ideas: [
      { term: 'Responsibility', text: 'A reason to change. If the finance team, the design team and the database team all edit the same class, it has three.' },
      { term: 'Cohesion', text: 'How well the things inside a class belong together. High cohesion means they change together, for the same reason.' },
      { term: 'Coupling', text: 'How much one class needs to know about another. Low coupling means you can change one without touching the other.' },
    ],
    realWorld: 'This is the S in SOLID. Do not take it too far: fifty classes with one tiny method each are as hard to follow as one giant class.',
    lab: {
      kind: 'sort', task: 'Split up the giant class. Where does each method belong?',
      piles: ['Invoice (the numbers)', 'InvoicePrinter (how it looks)', 'InvoiceStore (saving it)'],
      cards: [
        { text: 'addLine(product, quantity)', pile: 0, why: 'Adding a line changes what is owed, so it belongs with the numbers.' },
        { text: 'drawLogo()', pile: 1, why: 'A logo is purely about looks.' },
        { text: 'findById(id)', pile: 2, why: 'Finding a saved invoice depends on how invoices are stored.' },
        { text: 'calculateTax()', pile: 0, why: 'Tax rules are business rules. They should not care about PDFs or tables.' },
        { text: 'toPdf()', pile: 1, why: 'Turning an invoice into a document is presentation.' },
        { text: 'retryFailedSave()', pile: 2, why: 'Only the code that saves should know that saving can fail.' },
        { text: 'isOverdue(today)', pile: 0, why: 'Whether an invoice is late is a fact about the invoice.' },
        { text: 'formatCurrency(amount, country)', pile: 1, why: '1,000.00 or 1.000,00 is a question of display. The amount is the same.' },
      ],
    },
    quiz: [
      { ask: 'What is the best sign that a class does too much?', options: ['It has more than 100 lines', 'Unrelated requests keep making you edit it', 'It has several methods'], answer: 1, why: 'Size is only a hint. The real problem is unrelated reasons for change meeting in one place.' },
      { ask: 'What should you aim for?', options: ['High cohesion and low coupling', 'Low cohesion and high coupling', 'High cohesion and high coupling'], answer: 0, why: 'Keep related things together, and let separate things know little about each other.' },
    ],
  },
  {
    id: 'hand-it-over', line: 'objects', station: 'Hand it over', concept: 'Dependency injection',
    clue: 'Pass a class the things it needs, instead of letting it build them.',
    story: 'Every time you run the tests, a real credit card is charged. The checkout creates its own payment service, so the tests have no way to swap in a fake one.',
    ideas: [
      { term: 'Dependency', text: 'Something a class needs to do its job, such as a database or a payment service.' },
      { term: 'Injection', text: 'Passing that thing in from outside, usually through the constructor. It is a grand name for a parameter.' },
      { term: 'Why it helps', text: 'The class no longer decides which version it uses. Production passes the real one, and tests pass a fake.' },
    ],
    realWorld: 'Frameworks such as Spring, Angular and FastAPI can do the passing for you. The idea works just as well without a framework.',
    lab: {
      kind: 'code', task: 'Let the checkout accept its payment service, so a test never charges a real card.',
      given: `let realCharges = 0
class RealPayments {
  charge(amount) { realCharges++; return 'real card charged ' + amount }
}`,
      code: `class Checkout {
  constructor({{param}}) {
    this.payments = {{source}}
  }
  pay(amount) {
    return this.payments.charge(amount)
  }
}`,
      slots: { param: { options: ['', 'payments'], answer: 1 }, source: { options: ['new RealPayments()', 'RealPayments', 'payments'], answer: 2 } },
      checks: `const fake = { charge: (amount) => 'pretend charge ' + amount }
const reply = new Checkout(fake).pay(20)
log('In a test:', reply)
check('The test uses the fake service', reply === 'pretend charge 20')
check('No real card was charged in the test', realCharges === 0)
const live = new Checkout(new RealPayments()).pay(35)
log('In production:', live)
check('Production still charges the real card', live === 'real card charged 35')`,
    },
    quiz: [
      { ask: 'Which line makes a class hard to test?', options: ['constructor(clock) { this.clock = clock }', 'this.db = new ProductionDatabase()', 'return this.total * 2'], answer: 1, why: 'The class builds its own dependency, so a test cannot replace it.' },
      { ask: 'A constructor needs 11 dependencies. What is it probably telling you?', options: ['Dependency injection is a bad idea', 'The class is doing too many jobs', 'You need a faster computer'], answer: 1, why: 'Injection makes the problem visible. Before, those 11 dependencies were simply hidden.' },
    ],
  },
  {
    id: 'only-one', line: 'objects', station: 'Only one', concept: 'Singleton',
    clue: 'However many times you ask, you get the same single instance.',
    story: 'A user switches to dark mode, but half of the app stays light. Each screen has been creating its own Settings object, and they do not agree.',
    ideas: [
      { term: 'Singleton', text: 'A class that makes sure only one instance of itself exists, and gives everyone that one.' },
      { term: 'Lazy creation', text: 'The instance is built the first time someone asks, not before.' },
      { term: 'The catch', text: 'It is a global variable in disguise. Any code can change it, and tests can affect each other through it.' },
    ],
    realWorld: 'It is often better to create one object when the app starts and inject it where it is needed. You still have one instance, without the hidden global. With several threads, the creation check also needs protecting.',
    lab: {
      kind: 'code', task: 'Make sure every screen gets the same Settings object.',
      given: 'let built = 0',
      code: `class Settings {
  static #instance = null
  theme = 'light'
  constructor() { built++ }

  static get() {
    if ({{test}}) {
      Settings.#instance = new Settings()
    }
    return {{result}}
  }
}`,
      slots: {
        test: { options: ['true', 'Settings.#instance === null', 'Settings.#instance !== null'], answer: 1 },
        result: { options: ['Settings.#instance', 'new Settings()'], answer: 0 },
      },
      checks: `const menu = Settings.get()
const page = Settings.get()
menu.theme = 'dark'
log('Menu says', menu.theme, 'and the page says', page.theme)
log('Settings objects built:', built)
check('Both screens hold the same object', menu === page)
check('Changing the theme in one place changes it everywhere', page.theme === 'dark')
check('Only one object was ever built', built === 1)`,
    },
    quiz: [
      { ask: 'Why do singletons often annoy people who write tests?', options: ['They are slow', 'One test\'s changes leak into the next', 'They cannot have methods'], answer: 1, why: 'The instance outlives each test, so leftover state can make tests pass or fail depending on their order.' },
      { ask: 'Your app runs on five servers. How many instances of a singleton are there?', options: ['One', 'Five, one in each process', 'None'], answer: 1, why: 'A singleton is unique within one process. For a single shared value across servers, use a database or a similar shared store.' },
    ],
  },
  {
    id: 'the-maker', line: 'objects', station: 'The maker', concept: 'Factory',
    clue: 'One place decides which class to create, so callers never need to know.',
    story: 'Customers can choose email or text messages. The code that decides which sender to create has been copied into nine files, and two of them are wrong.',
    ideas: [
      { term: 'Factory', text: 'A function or class whose job is to create the right object for the situation.' },
      { term: 'Shared shape', text: 'Everything it makes offers the same methods, so the caller can use any of them in the same way.' },
      { term: 'One place to change', text: 'Adding a new kind means editing the factory, not every file that needs one.' },
    ],
    realWorld: 'If there is only one kind of object to create, just use new. A factory earns its place when there is a real decision to make.',
    lab: {
      kind: 'code', task: 'Finish the factory, then make the welcome message use it.',
      given: `class EmailNotifier { send(text) { return 'email: ' + text } }
class SmsNotifier { send(text) { return 'sms: ' + text } }`,
      code: `function makeNotifier(channel) {
  switch (channel) {
    case 'email': return new EmailNotifier()
    case 'sms':   return {{sms}}
    default:      {{other}}
  }
}

function welcome(user) {
  const notifier = {{create}}
  return notifier.send('Welcome ' + user.name)
}`,
      slots: {
        sms: { options: ['new EmailNotifier()', 'SmsNotifier', 'new SmsNotifier()'], answer: 2 },
        other: { options: ["throw new Error('Unknown channel: ' + channel)", 'return null'], answer: 0 },
        create: { options: ['new EmailNotifier()', 'makeNotifier(user.channel)'], answer: 1 },
      },
      checks: `const ada = welcome({ name: 'Ada', channel: 'email' })
log(ada)
check('Ada gets an email', ada === 'email: Welcome Ada')
let problem = 'no error'
try { welcome({ name: 'Bo', channel: 'pigeon' }) } catch (e) { problem = e.message }
log('Unknown channel gives:', problem)
check('An unknown channel gives a clear error', problem === 'Unknown channel: pigeon')
const lin = welcome({ name: 'Lin', channel: 'sms' })
log(lin)
check('Lin gets a text message', lin === 'sms: Welcome Lin')`,
    },
    quiz: [
      { ask: 'You add push notifications. With the factory in place, what has to change?', options: ['Every file that sends a message', 'A new class and one line in the factory', 'Nothing at all'], answer: 1, why: 'Callers only know about send(), so they do not notice the new kind.' },
      { ask: 'Why throw an error for an unknown channel, rather than return null?', options: ['It is faster', 'It fails where the mistake is, with a useful message', 'null is not allowed'], answer: 1, why: 'A null travels on and crashes somewhere else, far away from the cause.' },
    ],
  },
  {
    id: 'the-plug', line: 'objects', station: 'The plug', concept: 'Adapter',
    clue: 'Wrap something with the wrong interface so it fits the one your code expects.',
    story: 'You are moving to a new payment company. Your app calls charge(dollars). Theirs wants makePayment({ cents }) and replies in a different format. You have 60 files that call charge.',
    ideas: [
      { term: 'Adapter', text: 'A thin wrapper that translates between two interfaces, like a travel plug.' },
      { term: 'Translate both ways', text: 'Convert what goes in, and also what comes back. Forgetting the reply is a common mistake.' },
      { term: 'Protective layer', text: 'The vendor\'s names and formats stay in one file. Change vendor again, and you write one more adapter.' },
    ],
    realWorld: 'This goes well with dependency injection: your checkout receives "something with charge()", and never learns which company is behind it.',
    lab: {
      kind: 'code', task: 'Translate between your app and the new vendor, in both directions.',
      given: `const received = []
const vendor = {
  // Takes cents. Declines anything over $1,000.
  makePayment({ cents }) {
    received.push(cents)
    return { status: cents > 100000 ? 'DECLINED' : 'PAID' }
  },
}`,
      code: `class VendorAdapter {
  constructor(vendor) { this.vendor = vendor }

  // Our app expects: charge(dollars) returns { ok: true or false }
  charge(dollars) {
    const reply = this.vendor.makePayment({ cents: {{amount}} })
    return { ok: {{ok}} }
  }
}`,
      slots: {
        amount: { options: ['dollars', 'Math.round(dollars * 100)', 'dollars / 100'], answer: 1 },
        ok: { options: ["reply.status === 'PAID'", 'reply.status', 'true'], answer: 0 },
      },
      checks: `const payments = new VendorAdapter(vendor)
const small = payments.charge(12.5)
log('$12.50 was sent as', received[0], 'cents')
check('$12.50 arrives as 1250 cents', received[0] === 1250)
log('Our app sees ok =', small.ok)
check('A successful payment returns ok: true', small.ok === true)
const large = payments.charge(5000)
log('A declined $5,000 gives ok =', large.ok)
check('A declined payment returns ok: false', large.ok === false)`,
    },
    quiz: [
      { ask: 'What should an adapter not contain?', options: ['Unit conversions', 'Renamed fields', 'Your discount rules'], answer: 2, why: 'An adapter only translates. Business rules hidden in it would disappear when you change vendor.' },
      { ask: 'Adapter or factory: which changes the shape of an existing thing?', options: ['Adapter', 'Factory', 'Both'], answer: 0, why: 'A factory decides what to create. An adapter makes something that already exists fit.' },
    ],
  },
  {
    id: 'pick-a-plan', line: 'behaviour', station: 'Pick a plan', concept: 'Strategy',
    clue: 'Swap one algorithm for another at runtime, without a growing if-else chain.',
    story: 'Shipping started with one price. Then came express. Then store pickup, then partner rates. The function is now 200 lines of if and else, and everyone is afraid to touch it.',
    ideas: [
      { term: 'Strategy', text: 'Put each way of doing something in its own function or class, all with the same inputs and outputs.' },
      { term: 'Choose, then call', text: 'The main code picks a strategy and calls it. It does not know how the work is done.' },
      { term: 'Open and closed', text: 'You can add a new option without editing the code that uses them. This is the O in SOLID.' },
    ],
    realWorld: 'You use this every day: passing a compare function to sort() is the strategy pattern.',
    lab: {
      kind: 'code', task: 'Express costs $10 plus $2 per kilogram. New methods should work without editing shippingCost.',
      given: '// No helpers this time.',
      code: `const strategies = {
  standard: (kg) => 5,
  express:  (kg) => {{express}},
}

function shippingCost(order) {
  const strategy = {{choose}}
  return strategy(order.kg)
}`,
      slots: {
        express: { options: ['12 * kg', '10 + 2 * kg'], answer: 1 },
        choose: { options: ['strategies.standard', "order.method === 'express' ? strategies.express : strategies.standard", 'strategies[order.method]'], answer: 2 },
      },
      checks: `const standard = shippingCost({ method: 'standard', kg: 3 })
const express = shippingCost({ method: 'express', kg: 3 })
log('Standard, 3 kg: $' + standard)
log('Express, 3 kg: $' + express)
check('Standard costs $5', standard === 5)
check('Express for 3 kg costs $16', express === 16)
strategies.pickup = () => 0
const pickup = shippingCost({ method: 'pickup', kg: 3 })
log('Pickup, added later: $' + pickup)
check('A new method works without editing shippingCost', pickup === 0)`,
    },
    quiz: [
      { ask: 'When is a plain if-else the better choice?', options: ['When there are two simple options that rarely change', 'Never', 'When there are many options'], answer: 0, why: 'Patterns have a cost too. Use one when the branches keep growing or change for different reasons.' },
      { ask: 'What must all strategies share?', options: ['The same code', 'The same inputs and outputs', 'The same author'], answer: 1, why: 'The caller treats them alike, so they have to be interchangeable.' },
    ],
  },
  {
    id: 'wrap-it', line: 'behaviour', station: 'Wrap it', concept: 'Decorator',
    clue: 'Add a feature by wrapping something, leaving the original untouched.',
    story: 'Loading a user is slow, and the same user is loaded again and again. You want to add caching, but loadUser belongs to another team and you cannot edit it.',
    ideas: [
      { term: 'Decorator', text: 'A wrapper with the same interface as the thing inside it, plus something extra.' },
      { term: 'Stacking', text: 'Because the shape is the same, wrappers can be layered: logging around caching around the real call.' },
      { term: 'Not an adapter', text: 'An adapter changes the interface. A decorator keeps it and adds behaviour.' },
    ],
    realWorld: 'Web middleware works this way: logging, login checks and compression are layers around your handler. Order matters, because a cache outside the login check could show private data to the wrong person.',
    lab: {
      kind: 'code', task: 'Wrap loadUser with a cache, so each user is loaded only once.',
      given: `let loads = 0
const loadUser = (id) => { loads++; return { id, name: 'User ' + id } }`,
      code: `function withCache(load) {
  const saved = new Map()
  return (id) => {
    if (!saved.has(id)) saved.set(id, {{call}})
    return {{result}}
  }
}

const getUser = {{wrap}}`,
      slots: {
        call: { options: ['load', 'load(id)', 'getUser(id)'], answer: 1 },
        result: { options: ['saved.get(id)', 'load(id)'], answer: 0 },
        wrap: { options: ['loadUser', 'withCache(loadUser(1))', 'withCache(loadUser)'], answer: 2 },
      },
      checks: `const first = getUser(1)
getUser(1)
getUser(1)
log('Asked for user 1 three times. Loads:', loads)
check('The right user comes back', first.name === 'User 1')
check('Three requests cause one load', loads === 1)
const second = getUser(2)
log('Then asked for', second.name + '. Loads:', loads)
check('A different user is loaded separately', second.name === 'User 2' && loads === 2)`,
    },
    quiz: [
      { ask: 'Why must a decorator keep the same interface?', options: ['So callers can use it without noticing', 'To save memory', 'So it can be a singleton'], answer: 0, why: 'You can add or remove the wrapper without changing any code that uses it.' },
      { ask: 'You wrap a function with retries, then with logging on the outside. A call fails twice, then works. How many log lines appear?', options: ['One', 'Two', 'Three'], answer: 0, why: 'The outer logger sees one call. Put logging on the inside and it would see all three attempts.' },
    ],
  },
  {
    id: 'tell-everyone', line: 'behaviour', station: 'Tell everyone', concept: 'Observer',
    clue: 'Objects in one program sign up with a subject, which calls them when it changes.',
    story: 'When an order ships, email must go out, stock must change, and analytics wants to know. The Order class now imports all three, and a new team has just asked to be fourth.',
    ideas: [
      { term: 'Observer', text: 'Interested code signs up with the subject. When something happens, the subject calls everyone on its list.' },
      { term: 'Reversed knowledge', text: 'The order no longer knows about email or stock. They know about the order.' },
      { term: 'Unsubscribing', text: 'Give listeners a way to leave. Forgotten listeners keep running and waste memory.' },
    ],
    realWorld: 'Button click handlers work this way. It all happens inside one program, and usually right away, so one slow listener holds up the rest. Pub-sub, on the Messages line, takes the idea across many servers.',
    lab: {
      kind: 'code', task: 'Let any number of listeners follow an order, and let each one leave.',
      given: "const heard = { email: 0, stock: 0, analytics: 0 }",
      code: `class Order {
  listeners = []

  subscribe(fn) {
    {{add}}
    return () => {            // call this to unsubscribe
      {{remove}}
    }
  }

  ship() {
    {{notify}}
  }
}`,
      slots: {
        add: { options: ['this.listeners = [fn]', 'this.listeners.push(fn)'], answer: 1 },
        remove: { options: ['this.listeners = this.listeners.filter((l) => l !== fn)', 'this.listeners = []'], answer: 0 },
        notify: { options: ["this.listeners[0]('shipped')", "this.listeners.forEach((fn) => fn('shipped'))"], answer: 1 },
      },
      checks: `const order = new Order()
const stopEmail = order.subscribe(() => heard.email++)
order.subscribe(() => heard.stock++)
order.subscribe(() => heard.analytics++)
order.ship()
log('After one shipment:', JSON.stringify(heard))
check('All three listeners hear about it', heard.email === 1 && heard.stock === 1 && heard.analytics === 1)
stopEmail()
order.ship()
log('Email left, then another:', JSON.stringify(heard))
check('Email stops hearing after it leaves', heard.email === 1)
check('The others still hear', heard.stock === 2 && heard.analytics === 2)`,
    },
    quiz: [
      { ask: 'What does the subject need to know about its observers?', options: ['Their class names', 'Only how to call them', 'Their database tables'], answer: 1, why: 'That is why new observers can be added without changing the subject.' },
      { ask: 'An app gets slower the longer it is open, and one event now triggers 400 handlers. What is likely?', options: ['Handlers are added but never removed', 'The event is too large', 'The subject is a singleton'], answer: 0, why: 'This is a listener leak. Unsubscribe when a screen closes.' },
    ],
  },
  {
    id: 'pattern-spotter', line: 'behaviour', station: 'Pattern spotter', concept: 'Choosing the right pattern',
    clue: 'Look at the problem first, then name the pattern that solves it.',
    story: 'Knowing the patterns is half of the job. The other half is noticing which one a problem is asking for, including when the answer is a simple one.',
    ideas: [
      { term: 'Creating', text: 'Singleton limits how many exist. Factory decides which kind to make.' },
      { term: 'Connecting', text: 'Adapter changes an interface. Decorator keeps it and adds something.' },
      { term: 'Behaving', text: 'Strategy swaps how something is done. Observer tells others that it was done.' },
    ],
    realWorld: 'Patterns are useful mainly as shared words. "Put an adapter in front of it" replaces ten minutes at the whiteboard.',
    lab: {
      kind: 'sort', task: 'Which pattern fits each problem?',
      piles: ['Singleton', 'Factory', 'Adapter', 'Strategy', 'Decorator', 'Observer'],
      cards: [
        { text: 'A weather library returns Fahrenheit and odd field names. Your app uses Celsius.', pile: 2, why: 'The interface does not fit, so translate it with an adapter.' },
        { text: 'Let users sort results by price, rating or distance.', pile: 3, why: 'Three interchangeable ways to do one thing: strategy.' },
        { text: 'Add timing to every database call, without editing the database class.', pile: 4, why: 'Same interface, extra behaviour: decorator.' },
        { text: 'When a file is uploaded, several unrelated features need to react.', pile: 5, why: 'One event and many listeners: observer.' },
        { text: 'Open a .csv, .json or .xml file, and get the right parser for it.', pile: 1, why: 'One place decides which object to create: factory.' },
        { text: 'The whole process must share one pool of database connections.', pile: 0, why: 'Exactly one shared instance: singleton. Creating it at startup and injecting it works too.' },
        { text: 'Compress files with zip or gzip, depending on a user setting.', pile: 3, why: 'Swappable algorithms with the same job: strategy.' },
        { text: 'Wrap a message sender so that it also encrypts.', pile: 4, why: 'It still sends messages, with one thing added: decorator.' },
        { text: 'An old system only speaks XML, but your code expects plain objects.', pile: 2, why: 'You are converting one interface to another: adapter.' },
        { text: 'A spreadsheet cell changes, and every chart using it redraws.', pile: 5, why: 'The charts follow the cell: observer.' },
      ],
    },
    quiz: [
      { ask: 'What is the best reason to use a design pattern?', options: ['The code looks more professional', 'It solves a problem you actually have', 'The book recommends it'], answer: 1, why: 'A pattern with no problem behind it is only extra code to read.' },
      { ask: 'Decorator and adapter both wrap an object. How do you tell them apart?', options: ['A decorator keeps the interface, an adapter changes it', 'An adapter is always faster', 'There is no difference'], answer: 0, why: 'Ask what the caller sees. The same methods means decorator, and different ones means adapter.' },
    ],
  },
]
