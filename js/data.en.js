// English texts of the companies, products and news. The news lists keep the order of data.js,
// so one seed tells the same story in both languages.
export const SECTORS = {
  tech: "Technology",
  food: "Food and groceries",
  energy: "Energy and industry",
  health: "Health",
  transport: "Transport and logistics",
};

export const COMPANIES = {
  norolinka: {
    about: "Makes artificial intelligence software. Expectations are very high, so its price swings hard.",
    good: ["NöroLinka's AI assistant reached one million users in a week.", "A large bank chose NöroLinka's software."],
    bad: ["NöroLinka's new model fell behind its rivals in tests.", "NöroLinka's server costs doubled."] },
  kuantumbit: {
    about: "Develops processors and data center technology. It invests a lot and its income goes up and down.",
    good: ["KuantumBit released its new processor ahead of schedule.", "KuantumBit's data center capacity is already rented out."],
    bad: ["Production at KuantumBit's factory stopped for a month.", "KuantumBit's new processor overheats."] },
  pikselvadi: {
    about: "A game studio. It takes off when a game is a hit and falls hard when it is not.",
    good: ["PikselVadi's new game reached number one in the download charts.", "PikselVadi's game is becoming a TV series."],
    bad: ["PikselVadi delayed its long-awaited game.", "PikselVadi's latest game got low scores from players."] },
  siberkalkan: {
    about: "Sells cyber security and cloud storage. Its customers pay a subscription every month.",
    good: ["SiberKalkan signed security deals with three large companies.", "Cyber attacks increased and so did demand for SiberKalkan."],
    bad: ["SiberKalkan's storage service was down for a whole day.", "SiberKalkan's largest customer did not renew its contract."] },

  bolsepet: {
    about: "A discount supermarket chain. People shop on bad days too, so its price is calmer.",
    good: ["BolSepet is opening one hundred new stores this year.", "Families turned to discount stores and BolSepet's sales rose."],
    bad: ["BolSepet's rent costs rose quickly.", "A problem at BolSepet's warehouse left the shelves empty."] },
  kirkbasak: {
    about: "Produces flour, pasta and pulses. It grows slowly, but its products are in every home.",
    good: ["The wheat harvest was plentiful and KırkBaşak Gıda's costs fell.", "KırkBaşak Gıda starts selling pasta in three new countries."],
    bad: ["Drought raised the price of wheat and KırkBaşak Gıda is struggling.", "KırkBaşak Gıda recalled one of its products from the shelves."] },
  kozdekahve: {
    about: "A chain of coffee shops. It grows when it catches a trend and stands empty when the trend passes.",
    good: ["KözdeKahve's iced coffee became a social media trend.", "KözdeKahve is opening on university campuses."],
    bad: ["Coffee beans got more expensive and KözdeKahve's profit is melting.", "Young people are switching from coffee to matcha and KözdeKahve is quiet."] },
  tazerota: {
    about: "Delivers groceries and meals to your door. It grows fast but struggles to make a profit.",
    good: ["TazeRota reported a profit for the first time.", "TazeRota cut its delivery time to ten minutes."],
    bad: ["TazeRota's couriers want higher pay.", "TazeRota's discounts ended and orders dropped."] },

  gunesgucu: {
    about: "Makes solar panels and renewable energy. A power plant is expensive and earns its money back over years.",
    good: ["GüneşGücü announced a giant power plant in the desert.", "New support for solar energy is good news for GüneşGücü."],
    bad: ["Cheap imported panels cut GüneşGücü's sales.", "Construction of GüneşGücü's power plant is running late."] },
  demircelik: {
    about: "Produces metal for construction and cars. It earns when the economy speeds up and waits when it slows down.",
    good: ["The steel for a bridge project will come from DemirÇelik A.Ş.", "Car production rose and DemirÇelik A.Ş. is working overtime."],
    bad: ["Construction slowed and DemirÇelik A.Ş. has growing stocks.", "DemirÇelik A.Ş. shut down a furnace for maintenance."] },
  voltapil: {
    about: "Makes batteries for electric cars. It is a new field with great hope and great risk.",
    good: ["VoltaPil's new battery charges in five minutes.", "A large car brand chose VoltaPil for its batteries."],
    bad: ["VoltaPil recalled a series of batteries.", "The price of lithium jumped and VoltaPil's costs rose."] },
  karadamla: {
    about: "Runs a refinery and fuel stations. Its profit depends on the world oil price.",
    good: ["KaraDamla Petrol found a new oil field at sea.", "Holiday roads were full and KaraDamla Petrol had record sales."],
    bad: ["KaraDamla Petrol's refinery stopped for maintenance.", "Electric cars are spreading and KaraDamla Petrol's sales fell."] },

  biosifa: {
    about: "Develops vaccines and biotechnology. It researches for years and the result depends on a single approval.",
    good: ["BioŞifa's vaccine passed its final trial.", "BioŞifa received a large research grant."],
    bad: ["BioŞifa's vaccine trial did not give the expected result.", "BioŞifa's approval was delayed by six months."] },
  egeilac: {
    about: "Produces prescription drugs and vitamins. People always need medicine, so its price is calmer.",
    good: ["The flu season started early and Ege İlaç's sales rose.", "Ege İlaç opened its new vitamin factory."],
    bad: ["A cheap copy of Ege İlaç's best-selling drug came out.", "Ege İlaç has trouble finding raw materials."] },
  medtech: {
    about: "Sells hospital robots and imaging devices. It sells few products, but very expensive ones.",
    good: ["MedTech Sistemleri will sell surgical robots to forty hospitals.", "MedTech Sistemleri's new device was approved abroad."],
    bad: ["Hospitals put off buying devices and MedTech Sistemleri is waiting.", "A software error was found in MedTech Sistemleri's robot."] },

  maviliman: {
    about: "Carries containers and runs a port. It earns when world trade picks up.",
    good: ["MaviLiman won the contract to run a new port.", "World trade picked up and MaviLiman's ships are full."],
    bad: ["A storm closed MaviLiman's port for a week.", "Container prices fell and MaviLiman earns less."] },
  hizkargo: {
    about: "Delivers the parcels of online shopping. Its business booms on sale days.",
    good: ["HızKargo broke its daily parcel record during the sales week.", "HızKargo made a deal with a large online store."],
    bad: ["Complaints about late parcels at HızKargo increased.", "HızKargo's fuel costs rose."] },
  buluthava: {
    about: "Sells cheap plane tickets. The price of fuel and the holiday season decide its profit.",
    good: ["BulutHava's summer tickets sold out early.", "Jet fuel got cheaper and BulutHava's costs fell."],
    bad: ["BulutHava's pilots are preparing to strike.", "Fog made BulutHava cancel hundreds of flights."] },
};

export const PRODUCTS = {
  etf: { name: "Defter 18 ETF",
    about: "You buy a single share and own a piece of every company on this exchange. It trades during the session like a share." },
  ppf: { name: "Money Market Fund",
    about: "Puts your money into short-term, low-risk deals. It is used for money that is waiting. You buy and sell it on the same day." },
  hsf: { name: "Equity Fund",
    about: "A manager spreads your money over shares for you and takes a yearly fee for it. The gain is not taxed." },
  alf: { name: "Gold Fund",
    about: "Follows the price of gold. You do not have to store any gold, but there is a management fee." },
  brf: { name: "Bond Fund",
    about: "Invests in government and company bonds. Its value rises when interest rates fall and drops when they rise." },
  gold: { name: "Gold (gram)", code: "GOLD",
    about: "Gold is not a company and makes no profit. Its price depends on the world gold price and on the dollar rate." },
  usd: { name: "US Dollar",
    about: "When the dollar rate rises, it is worth more lira. The gap between the buying and selling price is your cost." },
  eur: { name: "Euro",
    about: "The euro is bought and sold like the dollar. The two often move in a similar direction." },
  bond: { name: "2-Year Government Bond", code: "BOND",
    about: "You lend money to the government and receive a coupon (interest) twice a year. If you sell early, the price depends on interest rates." },
};

export const GOLD_NEWS = {
  good: ["Uncertainty grew and investors are turning to gold.", "Central banks bought more gold."],
  bad: ["Things calmed down and interest in gold faded.", "A large fund sold part of its gold."],
};
export const MARKET_NEWS = {
  good: ["The economy grew faster than expected.", "Foreign investors are returning to the stock market.", "The country's credit rating was raised.",
    "Exports broke a record.", "Consumer confidence is at its highest in two years."],
  bad: ["There are signs of a slowdown in the economy.", "Foreign investors are leaving the stock market.", "Tension rose in the region and the market is nervous.",
    "Industrial production was weaker than expected.", "Unemployment rose."],
};
