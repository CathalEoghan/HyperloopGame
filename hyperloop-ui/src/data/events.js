// Why everyone is travelling during a Tourism Surge (reads as "With ___ under way"). Kept to holidays and time off,
// never a named event: concerts, festivals, summits and the like are Global Events now (data/globalEvents.js), and a
// Tourism Surge naming one would read as if one were on when it isn't. Each starts "a"/"an", which the official posts
// drop ("for the long weekend").
export const TOURISM_OCCASIONS = [
    'a bank holiday weekend',
    'a long weekend',
    'a national holiday',
    'a half-term break',
    'a school holiday',
    'a summer holiday',
    'an Easter break',
]

export const EVENTS = [

    // POSITIVE — Instant cash (5% of daily earnings)
    {
        id: 'award_won',
        type: 'positive',
        effectType: 'instantCash',
        title: 'Prestigious Award',
        description: (terminalName) => `${terminalName} has been named Terminal of the Year by the Global Transit Authority. A generous prize comes with the honour.`,
        duration: () => 0,
    },
    {
        id: 'government_grant',
        type: 'positive',
        effectType: 'instantCash',
        title: 'Government Grant',
        description: (terminalName) => `The government has awarded ${terminalName} a transport innovation grant. The funds have been deposited directly into your accounts.`,
        duration: () => 0,
    },
    {
        id: 'insurance_payout',
        type: 'positive',
        effectType: 'instantCash',
        title: 'Insurance Payout',
        description: (terminalName) => `An old insurance claim filed by ${terminalName} has finally been settled in your favour. The payout has arrived.`,
        duration: () => 0,
    },

    // POSITIVE — Passive income boost (+500% for 30s-3min)
    {
        id: 'profits_surge',
        type: 'positive',
        effectType: 'passiveBoost',
        title: 'Profits Through the Roof',
        description: (terminalName) => `Passenger numbers at ${terminalName} are surging beyond all projections. Revenue is significantly elevated.`,
        effect: { target: 'passive', multiplier: 6.0 },
        duration: () => Math.floor(Math.random() * 150 + 30),
    },
    {
        id: 'viral_coverage',
        type: 'positive',
        effectType: 'passiveBoost',
        title: 'Going Viral',
        description: (terminalName) => `A video of ${terminalName} has gone viral overnight. Curious visitors are flooding in and revenue is through the roof.`,
        effect: { target: 'passive', multiplier: 6.0 },
        duration: () => Math.floor(Math.random() * 150 + 30),
    },
    {
        id: 'celebrity_visit',
        type: 'positive',
        effectType: 'passiveBoost',
        title: 'Celebrity Sighting',
        description: (terminalName) => `A major celebrity was spotted travelling through ${terminalName}. The media coverage is bringing in passengers from across the network.`,
        effect: { target: 'passive', multiplier: 6.0 },
        duration: () => Math.floor(Math.random() * 150 + 30),
    },
    {
        id: 'tourism_surge',
        type: 'positive',
        effectType: 'passiveBoost',
        title: 'Tourism Surge',
        description: (terminalName, event) => `With ${event?.occasion || TOURISM_OCCASIONS[0]} under way, huge numbers of holidaymakers are travelling through ${terminalName}. Earnings are significantly elevated.`,
        effect: { target: 'passive', multiplier: 6.0 },
        duration: () => Math.floor(Math.random() * 150 + 30),
    },
    {
        id: 'record_day',
        type: 'positive',
        effectType: 'passiveBoost',
        title: 'Record Passenger Day',
        description: (terminalName) => `Today is shaping up to be the busiest day in ${terminalName}'s history. Every route is fully booked and revenue is flowing.`,
        effect: { target: 'passive', multiplier: 6.0 },
        duration: () => Math.floor(Math.random() * 150 + 30),
    },

    // POSITIVE — Work boost (50% for 30s-90s)
    {
        id: 'energised',
        type: 'positive',
        effectType: 'workBoost',
        title: 'Feeling Energised',
        description: () => `You're firing on all cylinders today. Every task you complete is generating exceptional results.`,
        effect: { target: 'work', multiplier: 1.5 },
        duration: () => Math.floor(Math.random() * 60 + 30),
    },
    {
        id: 'staff_motivated',
        type: 'positive',
        effectType: 'workBoost',
        title: 'Motivated Workforce',
        description: (terminalName) => `Morale is sky high at ${terminalName} today. Staff are going above and beyond and every Work tap earns more.`,
        effect: { target: 'work', multiplier: 1.5 },
        duration: () => Math.floor(Math.random() * 60 + 30),
    },
    {
        id: 'efficiency_drive',
        type: 'positive',
        effectType: 'workBoost',
        title: 'Efficiency Drive',
        description: () => `A new productivity initiative is paying off. Every action you take is yielding significantly more than usual.`,
        effect: { target: 'work', multiplier: 1.5 },
        duration: () => Math.floor(Math.random() * 60 + 30),
    },

    // NEGATIVE — Instant cash loss (2% of daily earnings)
    {
        id: 'lawsuit',
        type: 'negative',
        effectType: 'instantCashLoss',
        title: 'Lawsuit Filed',
        description: (terminalName) => `A passenger has filed a lawsuit against ${terminalName} following an incident last month. Your legal team has settled out of court.`,
        duration: () => 0,
    },
    {
        id: 'regulatory_fine',
        type: 'negative',
        effectType: 'instantCashLoss',
        title: 'Regulatory Fine',
        description: (terminalName) => `${terminalName} has been fined by the transport authority following a routine safety inspection. The penalty has been deducted from your accounts.`,
        duration: () => 0,
    },
    {
        id: 'equipment_damage',
        type: 'negative',
        effectType: 'instantCashLoss',
        title: 'Emergency Repairs',
        description: (terminalName) => `Critical equipment at ${terminalName} has failed unexpectedly. Emergency repair costs have hit the accounts hard.`,
        duration: () => 0,
    },

    // NEGATIVE — Passive income loss (50% for 30s-3min)
    {
        id: 'sickness_outbreak',
        type: 'negative',
        effectType: 'passivePenalty',
        // Not "Sickness Outbreak": that's a Global Event's name (a whole city), and this is a bug among the terminal's own staff
        title: 'Staff Sickness',
        description: (terminalName) => `A nasty bug is going round the staff at ${terminalName}. With so many off sick, fewer services are running and revenue has taken a hit.`,
        effect: { target: 'passive', multiplier: 0.5 },
        duration: () => Math.floor(Math.random() * 150 + 30),
    },
    {
        id: 'bad_press',
        type: 'negative',
        effectType: 'passivePenalty',
        title: 'Scathing Press Coverage',
        description: (terminalName) => `A national newspaper has published a damning report on ${terminalName}. Passenger bookings have temporarily dropped.`,
        effect: { target: 'passive', multiplier: 0.5 },
        duration: () => Math.floor(Math.random() * 150 + 30),
    },
    {
        id: 'bad_weather',
        type: 'negative',
        effectType: 'passivePenalty',
        title: 'Severe Weather',
        description: (terminalName) => `Extreme weather is causing disruption across the ${terminalName} network. Passengers are demanding refunds and revenue has taken a hit.`,
        effect: { target: 'passive', multiplier: 0.5 },
        duration: () => Math.floor(Math.random() * 150 + 30),
    },
    {
        id: 'security_incident',
        type: 'negative',
        effectType: 'passivePenalty',
        title: 'Security Incident',
        description: (terminalName) => `A security incident at ${terminalName} has made national headlines. Passenger numbers have fallen sharply while confidence is restored.`,
        effect: { target: 'passive', multiplier: 0.5 },
        duration: () => Math.floor(Math.random() * 150 + 30),
    },
    {
        id: 'staff_walkout',
        type: 'negative',
        effectType: 'passivePenalty',
        title: 'Staff Walkout',
        description: (terminalName) => `A portion of ${terminalName}'s staff have walked off the job over pay disputes. Operations are running at reduced capacity.`,
        effect: { target: 'passive', multiplier: 0.5 },
        duration: () => Math.floor(Math.random() * 150 + 30),
    },

    // NEGATIVE — Work penalty (50% for 30s-90s)
    {
        id: 'feeling_unwell',
        type: 'negative',
        effectType: 'workPenalty',
        title: 'Under the Weather',
        description: () => `You're not feeling your best today. Everything takes a little longer and results are below your usual standard.`,
        effect: { target: 'work', multiplier: 0.5 },
        duration: () => Math.floor(Math.random() * 60 + 30),
    },
    {
        id: 'distracted',
        type: 'negative',
        effectType: 'workPenalty',
        title: 'Distracted',
        description: () => `Your mind is elsewhere today. Despite your best efforts, your work output is significantly below par.`,
        effect: { target: 'work', multiplier: 0.5 },
        duration: () => Math.floor(Math.random() * 60 + 30),
    },
    {
        id: 'system_issues',
        type: 'negative',
        effectType: 'workPenalty',
        title: 'System Issues',
        description: (terminalName) => `${terminalName}'s management systems are experiencing technical difficulties. Manual operations (Work taps) are significantly less efficient than normal.`,
        effect: { target: 'work', multiplier: 0.5 },
        duration: () => Math.floor(Math.random() * 60 + 30),
    },
]

export function getRandomEvent(isPositiveOnly = false) {
    const pool = isPositiveOnly ? EVENTS.filter(e => e.type === 'positive') : EVENTS
    const event = pool[Math.floor(Math.random() * pool.length)]
    // Tourism Surge picks why everyone is travelling once, so the popup and the Hyper-Link post agree
    if (event.id === 'tourism_surge') return { ...event, occasion: TOURISM_OCCASIONS[Math.floor(Math.random() * TOURISM_OCCASIONS.length)] }
    return event
}