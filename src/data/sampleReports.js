// Realistic demo reports from locations in Pakistan. Times are relative to "now"
// so the demo always looks current.
const m = (mins) => new Date(Date.now() - mins * 60000).toISOString()

export const SAMPLE_REPORTS = [
  {
    type: 'Flood',
    location: 'Nowshera',
    description: 'Flood water has entered homes near the Kabul River. Several families trapped on rooftops, immediate rescue needed.',
    affected: 60,
    minutesAgo: 18,
  },
  {
    type: 'Flood',
    location: 'Nowshera city',
    description: 'Families trapped on roofs near Kabul River in Nowshera, water still rising.',
    affected: 40,
    minutesAgo: 9,
  },
  {
    type: 'Fire',
    location: 'Saddar, Karachi',
    description: 'Fire in a garment factory, smoke everywhere. Workers may still be inside the building.',
    affected: 35,
    minutesAgo: 42,
    status: 'In Progress',
  },
  {
    type: 'Earthquake',
    location: 'Quetta',
    description: 'Strong tremor. Cracks in several houses in Satellite Town, some people injured.',
    affected: 25,
    minutesAgo: 75,
  },
  {
    type: 'Flood',
    location: 'Dadu',
    description: 'Villages cut off by flood water, no food or clean water for two days. Elderly and children need help.',
    affected: 300,
    minutesAgo: 130,
  },
  {
    type: 'Flood',
    location: 'Sukkur',
    description: 'Streets waterlogged after heavy rain, road blocked near Barrage Road.',
    affected: 0,
    minutesAgo: 160,
  },
  {
    type: 'Earthquake',
    location: 'Muzaffarabad',
    description: 'Part of an old building collapsed after the earthquake. People may be under rubble.',
    affected: 12,
    minutesAgo: 55,
  },
  {
    type: 'Other',
    location: 'Swat',
    description: 'Landslide on the main road to Kalam, vehicles stuck, tourists cannot move forward.',
    affected: 80,
    minutesAgo: 200,
  },
  {
    type: 'Flood',
    location: 'Rawalpindi',
    description: 'Nullah Leh overflowing, water entering low-lying houses in Dhoke Ratta. Residents evacuating.',
    affected: 150,
    minutesAgo: 95,
  },
  {
    type: 'Fire',
    location: 'Lahore',
    description: 'Small fire in a market stall in Anarkali, put out by shopkeepers. Minor damage.',
    affected: 0,
    minutesAgo: 320,
    status: 'Resolved',
  },
  {
    type: 'Flood',
    location: 'Charsadda',
    description: 'Crops and livestock lost, some families displaced to the government school.',
    affected: 45,
    minutesAgo: 260,
  },
]
