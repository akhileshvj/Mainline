import type { Level } from './levels'

export const DISTRIBUTED_LEVELS: Level[] = [
  {
    id: 'find-it-fast', line: 'data', station: 'Find it fast', concept: 'Database indexes',
    clue: 'A sorted side-list that lets the database jump to a row instead of reading them all.',
    story: 'Login was instant with 100 users. With a million it takes seconds, because the database reads every row to find one email address.',
    ideas: [
      { term: 'Full scan', text: 'Reading every row. The work grows in step with the table.' },
      { term: 'Index', text: 'A separate, sorted list of values with pointers to their rows. Sorted data lets you skip most of it at every step.' },
      { term: 'The price', text: 'Every insert and update must also update the index, and it takes up space. Index what you search by, not everything.' },
    ],
    realWorld: 'Most databases use B-trees. Each step picks between hundreds of branches instead of two, so a few steps can cover millions of rows.',
    lab: { kind: 'index', task: 'Scan the table once, then beat it by using a sorted index.' },
    quiz: [
      { ask: 'A sorted list doubles from 1 million to 2 million entries. How many more steps does a binary search need?', options: ['Twice as many', 'One', '1 million'], answer: 1, why: 'Each step halves what is left, so doubling the list adds a single step.' },
      { ask: 'A table records millions of events an hour and is rarely searched. What should you do?', options: ['Index every column', 'Keep very few indexes', 'Use two copies of each index'], answer: 1, why: 'Each index slows down every write. With few reads, you would pay that price for nothing.' },
    ],
  },
  {
    id: 'five-copies', line: 'data', station: 'Five copies', concept: 'Replication and quorums',
    clue: 'Keep copies on several machines, and make reads and writes overlap.',
    story: 'One database is a risk, so you keep five copies. But copies take time to update. A user saves a new address, refreshes the page, and sees the old one.',
    ideas: [
      { term: 'Replica', text: 'A copy of the data on another machine. It keeps you running when one fails.' },
      { term: 'Stale read', text: 'An answer from a copy that has not heard the latest news.' },
      { term: 'Quorum', text: 'With N copies, wait for W of them on a write and ask R on a read. If R + W is more than N, every read meets at least one up-to-date copy.' },
    ],
    realWorld: 'Cassandra lets you choose these numbers for each query. Larger values are safer but slower, and they stop working sooner when machines fail. Real systems also need rules for writes that happen at the same time.',
    lab: { kind: 'quorum', task: 'Complete the three experiments with five copies.' },
    quiz: [
      { ask: 'You have N = 3 and W = 2. What is the smallest R that always sees the latest write?', options: ['1', '2', '3'], answer: 1, why: 'R + W must be more than 3, so R = 2. Any two copies must include one of the two that were written.' },
      { ask: 'You set W = 5 with five copies. What happens when one machine is down?', options: ['Writes are refused', 'Writes become faster', 'Nothing changes'], answer: 0, why: 'All five must confirm, so one failure stops every write. That is the cost of waiting for everybody.' },
    ],
  },
  {
    id: 'split-it', line: 'data', station: 'Split it up', concept: 'Sharding and hot partitions',
    clue: 'Divide the rows between databases, and choose the dividing key with care.',
    story: 'The data no longer fits on one machine, so you split the orders over four. Somehow one machine is on fire while the other three are nearly idle.',
    ideas: [
      { term: 'Shard', text: 'One slice of the data, on its own machine. Also called a partition.' },
      { term: 'Shard key', text: 'The field that decides where a row lives. A good key spreads rows evenly and matches how you search.' },
      { term: 'Hot partition', text: 'A shard that gets far more than its share, often because one value is hugely popular.' },
    ],
    realWorld: 'Changing a shard key later means moving the data while people are using it. Delay sharding until you need it, and think hard about the key when you do.',
    lab: { kind: 'shard', task: 'Find a key that spreads the orders and keeps each customer together. Then deal with a celebrity.' },
    quiz: [
      { ask: 'You shard events by today\'s date. What happens?', options: ['All of today\'s writes hit one shard', 'Writes spread evenly', 'Reads fail'], answer: 0, why: 'Every new event has the same date, so one machine does all the work.' },
      { ask: 'You shard by order ID, then ask for one customer\'s orders. What does it cost?', options: ['One shard is asked', 'Every shard has to be asked', 'It is impossible'], answer: 1, why: 'That customer\'s orders could be anywhere. This is called scatter-gather, and the slowest shard sets the pace.' },
    ],
  },
  {
    id: 'hard-choice', line: 'data', station: 'The hard choice', concept: 'CAP theorem',
    clue: 'When the network splits, refuse to answer or risk being out of date.',
    story: 'The cable between your two data centres has been cut. Both are running, but they cannot talk. A request arrives. Do you answer with what you have, or refuse until you are sure?',
    ideas: [
      { term: 'Network partition', text: 'Machines are alive but cannot reach each other. Over a network you cannot rule it out, so you have to plan for it.' },
      { term: 'Choose consistency', text: 'Refuse some requests rather than give an answer that may be wrong.' },
      { term: 'Choose availability', text: 'Answer everyone with what you have, and sort out the differences later.' },
    ],
    realWorld: 'The choice only applies while the network is split, and you can make it per feature. One shop can be strict about payments and relaxed about reviews.',
    lab: {
      kind: 'sort', task: 'The network is split. What should each feature do?',
      piles: ['Refuse until sure (consistency)', 'Answer anyway (availability)'],
      cards: [
        { text: 'Selling the last seat on a flight', pile: 0, why: 'Two people with one seat is worse than asking someone to try again.' },
        { text: 'Showing how many likes a photo has', pile: 1, why: 'Nobody is harmed by 1,204 instead of 1,207.' },
        { text: 'Registering a unique username', pile: 0, why: 'Both sides could give the same name to different people, and that is painful to undo.' },
        { text: 'Adding an item to a shopping cart', pile: 1, why: 'Two carts can be merged later. Refusing the customer loses a sale.' },
        { text: 'Showing film recommendations', pile: 1, why: 'Yesterday\'s suggestions are still useful.' },
        { text: 'Deciding which server is the leader', pile: 0, why: 'Two leaders could both accept changes and damage the data. This is called split brain.' },
        { text: 'Showing a friend as "online"', pile: 1, why: 'Slightly old information is fine here.' },
        { text: 'Using a one-time discount code', pile: 0, why: 'If both sides accept it, it was not one-time.' },
      ],
    },
    quiz: [
      { ask: 'Why not simply choose both?', options: ['It costs too much', 'During a split, a machine cannot both answer and be sure it has the latest data', 'You can, with faster machines'], answer: 1, why: 'The latest write may be on the side it cannot reach. It has to wait or guess.' },
      { ask: 'What question helps you choose for a feature?', options: ['Which database is popular?', 'What is worse: a wrong answer or no answer?', 'How many servers do we have?'], answer: 1, why: 'It is a decision about the product as much as about technology.' },
    ],
  },
  {
    id: 'broadcast', line: 'messages', station: 'Broadcast', concept: 'Publish and subscribe',
    clue: 'Send an event to a topic, and every service subscribed to it gets its own copy.',
    story: 'The order service calls email, then stock, then analytics, one after another. When analytics is down, orders fail. Why should a chart stop someone from buying shoes?',
    ideas: [
      { term: 'Topic', text: 'A named channel. Publishers send events to it without knowing who is listening.' },
      { term: 'Subscription', text: 'Each subscribing service gets its own copy of every event. In a work queue, by contrast, each job goes to one worker.' },
      { term: 'Durable subscription', text: 'The broker keeps events for a subscriber that is offline, and delivers them when it returns.' },
    ],
    realWorld: 'Redis Pub/Sub delivers only to those listening right now. Google Cloud Pub/Sub, and SNS combined with SQS, keep messages until they are handled or expire. Know which kind you have.',
    lab: { kind: 'pubsub', task: 'Connect services to topics, then see what happens when one is offline.' },
    quiz: [
      { ask: 'Three copies of your email service run at once, and each customer should get one email. What do you need?', options: ['Each copy with its own subscription', 'One subscription that the copies share', 'Three topics'], answer: 1, why: 'With a shared subscription, each event goes to one copy. Separate subscriptions would send three emails.' },
      { ask: 'How is pub-sub different from the observer pattern?', options: ['A broker sits in the middle, so the two sides can be separate programs', 'It allows only one listener', 'It is the same thing'], answer: 0, why: 'Observers are called directly inside one program. With pub-sub, neither side needs to know the other, or even be online at the same time.' },
    ],
  },
  {
    id: 'the-log', line: 'messages', station: 'The log', concept: 'Event streams and consumer groups',
    clue: 'Events stay in order after they are read, so you can rewind and replay them.',
    story: 'A bug made last week\'s revenue report wrong. You have fixed the code, but a queue deletes messages once they are handled. If only you could run the week again.',
    ideas: [
      { term: 'Log', text: 'Events are added to the end and stay there after being read. Each reader keeps its own place, called an offset.' },
      { term: 'Partition', text: 'The log is split so that several consumers can share the work. Events with the same key go to the same partition, which keeps them in order.' },
      { term: 'Consumer group', text: 'Consumers that share the work. Each partition is read by one member, so extra members beyond the number of partitions sit idle.' },
    ],
    realWorld: 'Kafka works like this. Order is promised only within a partition, so choose a key for things that must stay in order, such as one customer\'s account.',
    lab: { kind: 'log', task: 'Complete the three experiments on a log with three partitions.' },
    quiz: [
      { ask: 'A topic has 6 partitions and your group has 8 consumers. How many are working?', options: ['8', '6', '2'], answer: 1, why: 'Each partition goes to one consumer, so two have nothing to do.' },
      { ask: 'When is a log a better choice than a simple queue?', options: ['When several teams need the same events, or you may need to replay them', 'When each job should be deleted once done', 'When you have only one event a day'], answer: 0, why: 'Readers are independent, and history remains. For plain background jobs, a queue is simpler.' },
    ],
  },
  {
    id: 'twice', line: 'messages', station: 'Delivered twice', concept: 'Idempotency',
    clue: 'Handling the same message again has no extra effect.',
    story: 'A worker charged a card, then crashed before it could say "done". The broker did the sensible thing and delivered the message again. The customer has paid twice.',
    ideas: [
      { term: 'At least once', text: 'Most brokers promise that a message will arrive, not that it will arrive only once.' },
      { term: 'Idempotent', text: 'Doing it twice has the same result as doing it once. "Set the price to 10" is. "Add 10" is not.' },
      { term: 'Idempotency key', text: 'A unique ID for each piece of work. Remember the ones you have done, and return the earlier result for a repeat.' },
    ],
    realWorld: 'This lesson keeps its list in memory. A real service stores the key in the same database transaction as the work. Payment APIs such as Stripe accept an idempotency key with each request.',
    lab: {
      kind: 'code', task: 'Make a repeated message harmless, without blocking a real second purchase.',
      given: `const charges = []
function chargeCard(amount) {
  charges.push(amount)
  return 'receipt ' + charges.length
}`,
      code: `const processed = new Map()

function handlePayment(message) {
  const key = {{key}}
  if (processed.has(key)) {{seen}}

  const receipt = chargeCard(message.amount)
  {{remember}}
  return receipt
}`,
      slots: {
        key: { options: ['message.amount', 'Math.random()', 'message.id'], answer: 2 },
        seen: { options: ['return processed.get(key)', "throw new Error('Duplicate')"], answer: 0 },
        remember: { options: ['processed.clear()', 'processed.set(key, receipt)'], answer: 1 },
      },
      checks: `const a = handlePayment({ id: 'm1', amount: 30 })
const b = handlePayment({ id: 'm1', amount: 30 })
log('First delivery:', a)
log('Second delivery:', b)
check('The card is charged once', charges.length === 1)
check('The repeat gets the same receipt', a === b)
const c = handlePayment({ id: 'm2', amount: 30 })
log('A new purchase at the same price:', c)
check('A different purchase is still charged', charges.length === 2 && c === 'receipt 2')`,
    },
    quiz: [
      { ask: 'Which of these is already idempotent?', options: ['Add $5 to the balance', 'Set the status to "shipped"', 'Send a text message'], answer: 1, why: 'Setting the same status again changes nothing. The other two have a new effect each time.' },
      { ask: 'Who should create the idempotency key for a payment?', options: ['The client, once per purchase, reused on every retry', 'The server, fresh on every request', 'Nobody'], answer: 0, why: 'A key made fresh for each request would differ on the retry, so the server could not recognise it.' },
    ],
  },
  {
    id: 'the-outbox', line: 'messages', station: 'The outbox', concept: 'Transactional outbox',
    clue: 'Save the event in the same transaction as the data, then send it afterwards.',
    story: 'You save an order, then publish "order placed". One day the server crashes between the two. The order exists, but nobody ever packs it.',
    ideas: [
      { term: 'Dual write', text: 'Changing two systems with no shared transaction. A crash in between leaves them disagreeing.' },
      { term: 'Outbox', text: 'A table in your own database. Save the order and the event together, so either both exist or neither does.' },
      { term: 'Relay', text: 'A separate process that reads the outbox, publishes each event, then marks it as sent.' },
    ],
    realWorld: 'The relay can crash after publishing but before marking, so an event may be sent twice. That is why the stop before this one matters: consumers must be idempotent.',
    lab: {
      kind: 'code', task: 'Make sure an event goes out for every saved order, and never for an order that was not saved.',
      given: `let orders = [], outbox = [], published = []
let crashAfterCommit = false, commitFails = false, brokerDown = false
const broker = {
  publish(event) { if (brokerDown) throw new Error('broker down'); published.push(event.id) },
}
const db = {
  transaction(work) {                       // all or nothing
    const staged = []
    work({ save: (table, row) => staged.push([table, row]) })
    if (commitFails) throw new Error('rolled back')
    for (const [table, row] of staged) (table === 'orders' ? orders : outbox).push({ ...row, sent: false })
    if (crashAfterCommit) throw new Error('server crashed')
  },
  unsent: () => outbox.filter((e) => !e.sent),
  markSent: (event) => { event.sent = true },
}`,
      code: `function placeOrder(order) {
  const event = { type: 'OrderPlaced', id: order.id }
  db.transaction((tx) => {
    tx.save('orders', order)
    {{inside}}
  })
  {{after}}
}

// Runs every second in a separate process
function relay() {
  for (const event of db.unsent()) {
    {{send}}
  }
}`,
      slots: {
        inside: { options: ['// nothing here', 'broker.publish(event)', "tx.save('outbox', event)"], answer: 2 },
        after: { options: ['// nothing here', 'broker.publish(event)'], answer: 0 },
        send: { options: ['db.markSent(event); broker.publish(event)', 'broker.publish(event); db.markSent(event)'], answer: 1 },
      },
      checks: `const attempt = (fn) => { try { fn() } catch (e) { log('  (' + e.message + ')') } }
log('Order 1: a normal day')
attempt(() => placeOrder({ id: 1 })); attempt(relay); attempt(relay)
check('A normal order is announced once', published.filter((id) => id === 1).length === 1)
log('Order 2: the server crashes just after saving')
crashAfterCommit = true; attempt(() => placeOrder({ id: 2 })); crashAfterCommit = false
attempt(relay)
check('A crash after saving does not lose the event', published.includes(2))
log('Order 3: the database refuses to save')
commitFails = true; attempt(() => placeOrder({ id: 3 })); commitFails = false
attempt(relay)
check('An order that was never saved is never announced', !published.includes(3))
log('Order 4: the broker is down for a moment')
attempt(() => placeOrder({ id: 4 })); brokerDown = true; attempt(relay); brokerDown = false
attempt(relay)
check('The event goes out once the broker is back', published.includes(4))
log('Announced orders:', published.join(', '))`,
    },
    quiz: [
      { ask: 'Why not publish first and save the order afterwards?', options: ['The save might fail, and you have announced an order that does not exist', 'Publishing is slower', 'Brokers do not allow it'], answer: 0, why: 'Swapping the order only swaps the problem. The two steps can still disagree.' },
      { ask: 'What guarantee does an outbox give?', options: ['Exactly once', 'At least once', 'At most once'], answer: 1, why: 'Events are not lost, but some may be repeated, so consumers must cope with duplicates.' },
    ],
  },
  {
    id: 'undo-it', line: 'messages', station: 'Undo it', concept: 'Sagas',
    clue: 'A long process across services, with an undo for each step that has finished.',
    story: 'A trip needs a flight, a hotel and a payment, each owned by a different service. The card is declined at the last step, and now someone has a hotel room they never paid for.',
    ideas: [
      { term: 'Saga', text: 'A chain of small transactions, one per service, instead of one big transaction across them all.' },
      { term: 'Compensation', text: 'An action that makes up for an earlier step, such as a refund or a cancellation.' },
      { term: 'In reverse', text: 'Undo only what has finished, newest first, because later steps may depend on earlier ones.' },
    ],
    realWorld: 'Some things cannot be undone, such as a sent email, so put those last. Compensations can fail too, so they need retries, and other users may see the half-finished state for a moment.',
    lab: {
      kind: 'code', task: 'If a step fails, undo the finished ones, newest first.',
      given: `let history = [], cardWorks = true
const act = (name) => () => { history.push(name) }
const chargeCard = () => { if (!cardWorks) throw new Error('declined'); history.push('charge card') }`,
      code: `const steps = [
  { run: act('book flight'), undo: act('cancel flight') },
  { run: act('book hotel'),  undo: act('cancel hotel') },
  { run: chargeCard,         undo: act('refund card') },
]

function bookTrip() {
  const done = []
  for (const step of steps) {
    try {
      step.run()
      {{record}}
    } catch {
      {{compensate}}
      return 'cancelled'
    }
  }
  return 'booked'
}`,
      slots: {
        record: { options: ['done.push(step)', 'done.push(steps[0])'], answer: 0 },
        compensate: { options: ['steps.forEach((s) => s.undo())', 'done.forEach((s) => s.undo())', 'done.reverse().forEach((s) => s.undo())'], answer: 2 },
      },
      checks: `const good = bookTrip()
log('Card works:', history.join(', '))
check('A normal trip is booked', good === 'booked' && history.length === 3)
history = []; cardWorks = false
const bad = bookTrip()
log('Card declined:', history.join(', '))
check('A failed trip reports "cancelled"', bad === 'cancelled')
check('A card that was never charged is not refunded', !history.includes('refund card'))
check('The hotel is cancelled first, then the flight', history.slice(2).join() === 'cancel hotel,cancel flight')`,
    },
    quiz: [
      { ask: 'How does a saga differ from a database transaction?', options: ['Others can see the steps before the whole saga finishes', 'It is always faster', 'It cannot fail'], answer: 0, why: 'Each step commits on its own. There is no isolation between the steps, so design for the in-between states.' },
      { ask: 'Which step should go last?', options: ['One that is easy to undo', 'One that cannot be undone', 'It makes no difference'], answer: 1, why: 'Do it only when everything else has worked, and you will never need to undo it.' },
    ],
  },
  {
    id: 'try-again', line: 'pressure', station: 'Try again', concept: 'Retries, backoff and jitter',
    clue: 'Wait longer after each failure, with some randomness so clients do not return together.',
    story: 'Your service paused for two seconds. Ten thousand clients all failed, waited exactly one second, and tried again together. It has been going down every second since.',
    ideas: [
      { term: 'Exponential backoff', text: 'Double the wait after each failure, so a struggling service gets room to recover. Set a maximum.' },
      { term: 'Jitter', text: 'Randomise the wait. Without it, clients that failed together come back together.' },
      { term: 'Retry storm', text: 'Retries that create more load than the original problem. Limit how many times you try.' },
    ],
    realWorld: 'Retry only what might work next time. A timeout may pass, but "wrong password" will not. And retry only actions that are safe to repeat.',
    lab: {
      kind: 'code', task: 'Start at up to 100 ms, double each time, never exceed 5 seconds, and spread clients out.',
      given: '// attempt is 0 for the first retry, then 1, 2, 3...',
      code: `function delayFor(attempt) {
  const wait = {{grow}}
  const capped = {{cap}}
  return {{spread}}
}`,
      slots: {
        grow: { options: ['100', '100 * attempt', '100 * 2 ** attempt'], answer: 2 },
        cap: { options: ['Math.min(wait, 5000)', 'Math.max(wait, 5000)', 'wait'], answer: 0 },
        spread: { options: ['capped', 'Math.random() * capped', 'capped + 1'], answer: 1 },
      },
      checks: `const longest = (attempt) => Math.max(...Array.from({ length: 2000 }, () => delayFor(attempt)))
const limits = [0, 1, 2, 3, 4].map(longest)
limits.forEach((ms, i) => log('Retry ' + (i + 1) + ': waits up to ' + Math.round(ms) + ' ms'))
check('The longest wait doubles each time, from 100 ms', limits.every((ms, i) => ms > 90 * 2 ** i && ms <= 100 * 2 ** i))
const late = longest(12)
log('Retry 13: waits up to ' + Math.round(late) + ' ms')
check('It never waits more than 5 seconds', late <= 5000 && late > 4000)
const slots = new Set(Array.from({ length: 1000 }, () => Math.floor(delayFor(5) / 100)))
log('1,000 clients return in ' + slots.size + ' different tenths of a second')
check('Clients that fail together do not return together', slots.size > 20)`,
    },
    quiz: [
      { ask: 'Which error is worth retrying?', options: ['400: your request is malformed', '503: temporarily unavailable', '401: not signed in'], answer: 1, why: 'A temporary problem may pass. The same bad request will fail the same way every time.' },
      { ask: 'Three services in a chain each try a call 3 times. The last one is down. How many calls can it get for one user request?', options: ['3', '9', '27'], answer: 2, why: 'If A, B and C each try 3 times, the calls multiply: 3 x 3 x 3 = 27. Retry at one level, not at all of them.' },
    ],
  },
  {
    id: 'the-breaker', line: 'pressure', station: 'The breaker', concept: 'Circuit breakers',
    clue: 'After repeated failures, stop calling for a while and fail fast.',
    story: 'The reviews service is down. Every product page waits for it to time out, all your server slots fill up with waiting, and now the whole shop is down because of reviews.',
    ideas: [
      { term: 'Closed', text: 'Normal. Calls go through, and failures are counted.' },
      { term: 'Open', text: 'Too many failures. Calls are skipped, and a fallback is returned at once, such as a page without reviews.' },
      { term: 'Half-open', text: 'After a pause, let a call through as a test. If it works, close the breaker. If not, open it again.' },
    ],
    realWorld: 'A breaker needs a sensible fallback: saved data, a default, or an honest message. Together with timeouts, it keeps one broken part from taking down the rest.',
    lab: {
      kind: 'code', task: 'Open after 3 failures in a row, rest for 5 seconds, then test the service again.',
      given: `const clock = { now: 0 }
let healthy = true, calls = 0
const reviews = () => {
  calls++
  if (!healthy) throw new Error('timeout')
  return 'reviews'
}`,
      code: `class Breaker {
  failures = 0
  openedAt = null

  call(fn) {
    if (this.openedAt !== null && {{resting}}) {
      return {{fast}}
    }
    try {
      const result = fn()
      {{success}}
      return result
    } catch {
      this.failures++
      if ({{trip}}) this.openedAt = clock.now
      return 'fallback'
    }
  }
}`,
      slots: {
        resting: { options: ['clock.now - this.openedAt > 5000', 'clock.now - this.openedAt < 5000'], answer: 1 },
        fast: { options: ["'fallback'", 'fn()'], answer: 0 },
        success: { options: ['this.failures++', 'this.failures = 0; this.openedAt = null'], answer: 1 },
        trip: { options: ['this.failures >= 1', 'this.failures >= 3'], answer: 1 },
      },
      checks: `const breaker = new Breaker()
const ask = () => breaker.call(reviews)
healthy = false; ask(); healthy = true
check('One failure does not open it', ask() === 'reviews')
healthy = false; calls = 0
for (let i = 0; i < 50; i++) ask()
log('Service down, 50 page views. Calls that reached it:', calls)
check('After 3 failures, calls stop reaching the service', calls === 3)
check('Pages still get a fallback', ask() === 'fallback')
clock.now += 6000; calls = 0; ask(); ask()
log('6 seconds later, still down. Test calls:', calls)
check('One test call is made, then it opens again', calls === 1)
clock.now += 6000; healthy = true
const back = ask()
log('6 seconds later, service is back:', back)
check('It closes once the service recovers', back === 'reviews' && ask() === 'reviews')
healthy = false; ask(); healthy = true
check('The failure count starts again from zero', ask() === 'reviews')`,
    },
    quiz: [
      { ask: 'What is the main benefit of failing fast?', options: ['Your own capacity is not used up by waiting', 'The broken service is repaired', 'Users see fewer pages'], answer: 0, why: 'Slots that wait on a dead service cannot serve anybody. Freeing them keeps the rest of your app alive.' },
      { ask: 'Retries and circuit breakers: which is for what?', options: ['Retries for brief glitches, breakers for longer outages', 'They do the same thing', 'Use retries only after the breaker opens'], answer: 0, why: 'A retry bets that the next call will work. A breaker accepts that it will not, for now.' },
    ],
  },
]
