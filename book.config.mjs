export default {
  id: 'renaissance',
  slug: 'renaissance-book',
  theme: 'aldine-folio',
  title: 'The Renaissance',
  subtitle: 'Humanism, Civic Power, Artistic Invention, and the Global Remaking of Knowledge (1300–1633)',
  editionNote: 'Aldine Folio Edition · 100-Page Digital Monograph',
  companion: {
    label: 'Companion Volume: The Industrial Revolution',
    url: 'https://amirahmedimtiaz.github.io/industrial-revolution-book/',
    shortTitle: 'The Industrial Revolution'
  },
  parts: [
    'Part I: Foundations, Politics & Material Wealth',
    'Part II: Minds, Print & Sacred Fractures',
    'Part III: Vision, Space & Acoustic Worlds',
    'Part IV: Cosmos, Society & the Global World'
  ],
  chapterManifest: [
    {
      chapter: 1,
      part: 'Part I: Foundations, Politics & Material Wealth',
      era: '1300–1420',
      title: 'Historiography, Precursors & the Crisis of the Fourteenth Century',
      subtitle: 'From Vasari and Burckhardt to the Black Death, Trecento finance, and Dante–Giotto–Petrarch'
    },
    {
      chapter: 2,
      part: 'Part I: Foundations, Politics & Material Wealth',
      era: '1400–1559',
      title: 'Italian City-States, Political Craft & the Republics vs. Signorie',
      subtitle: 'Florence, Venice, Milan, Rome, Naples, resident diplomacy, and Machiavellian statecraft'
    },
    {
      chapter: 3,
      part: 'Part I: Foundations, Politics & Material Wealth',
      era: '1350–1600',
      title: 'Commerce, Banking, Material Wealth & Global Trade Networks',
      subtitle: 'Double-entry ledgers, Medici and Fugger finance, guilds, and Mediterranean luxury exchange'
    },
    {
      chapter: 4,
      part: 'Part II: Minds, Print & Sacred Fractures',
      era: '1390–1520',
      title: 'Humanism, Philology & the Recovery of Antiquity',
      subtitle: 'Manuscript hunting, Greek émigrés, Lorenzo Valla, Neoplatonism, and civic humanism'
    },
    {
      chapter: 5,
      part: 'Part II: Minds, Print & Sacred Fractures',
      era: '1450–1616',
      title: 'The Printing Revolution, Vernacular Literature & Information Networks',
      subtitle: 'Gutenberg, Aldus Manutius, the incunabula boom, Montaigne, Cervantes, and Shakespeare'
    },
    {
      chapter: 6,
      part: 'Part II: Minds, Print & Sacred Fractures',
      era: '1480–1600',
      title: 'Northern Humanism, the Reformations & Confessional Fracture',
      subtitle: 'Erasmus, More, Luther, Calvin, the Council of Trent, and confessional Europe'
    },
    {
      chapter: 7,
      part: 'Part III: Vision, Space & Acoustic Worlds',
      era: '1401–1580',
      title: 'Visual Arts I: Quattrocento Breakthroughs & the High Renaissance in Italy',
      subtitle: 'Linear perspective, bottega contracts, Leonardo, Michelangelo, Raphael, Titian, and Mannerism'
    },
    {
      chapter: 8,
      part: 'Part III: Vision, Space & Acoustic Worlds',
      era: '1418–1600',
      title: 'Architecture, Urbanism & Engineering Spectacle',
      subtitle: 'Brunelleschi’s Dome, Alberti, Palladio, ideal cities, bastion fortifications, and machines'
    },
    {
      chapter: 9,
      part: 'Part III: Vision, Space & Acoustic Worlds',
      era: '1420–1610',
      title: 'The Northern Renaissance, Music & Performing Culture',
      subtitle: 'Netherlandish oils, Dürer, Bruegel, Franco-Flemish polyphony, Palestrina, and early opera'
    },
    {
      chapter: 10,
      part: 'Part IV: Cosmos, Society & the Global World',
      era: '1450–1633',
      title: 'Natural Philosophy, Anatomy, Astronomy & the Seeds of Modern Science',
      subtitle: 'Vesalius, Copernicus, Brahe, Kepler, Galileo, symbolic algebra, and natural magic'
    },
    {
      chapter: 11,
      part: 'Part IV: Cosmos, Society & the Global World',
      era: '1400–1600',
      title: 'Daily Life, Gender, Law, Marginality & Social Worlds',
      subtitle: 'The 1427 Catasto, Querelle des Femmes, quarantena, the Venetian Ghetto, and African presence'
    },
    {
      chapter: 12,
      part: 'Part IV: Cosmos, Society & the Global World',
      era: '1400–1620',
      title: 'Global Encounters, Empires & the Polycentric World',
      subtitle: 'Cartography, Columbian Exchange, Potosí silver, Valladolid, and Eurasian–African renaissances'
    }
  ],
  charts: [
    {
      id: 'incunabula-centers',
      plate: 'FOLIO I · THE PRINT EXPLOSION',
      title: 'Leading Fifteenth-Century Printing Centers (ISTC Incunabula, 1450–1500)',
      subtitle: 'Surviving cataloged editions across Europe’s premier incunabula hubs out of ~28,500–30,500 total recorded editions.',
      source: 'British Library / CERL Incunabula Short Title Catalogue (ISTC); Eltjo Buringh & Jan Luiten van Zanden (2009).',
      type: 'bar',
      labels: ['Venice', 'Paris', 'Rome', 'Cologne', 'Lyon', 'Leipzig', 'Augsburg', 'Nuremberg'],
      datasets: [
        {
          label: 'Cataloged Incunabula Editions (1450–1500)',
          data: [3550, 2760, 1920, 1530, 1300, 1250, 1150, 1050],
          role: 'primary'
        }
      ],
      yTitle: 'Distinct Printed Editions',
      takeaway: 'Venice alone accounted for roughly 12.5% of all surviving fifteenth-century editions (~3,550+ editions), ahead of Paris (~2,760+) and Rome (~1,920+), turning movable type into a pan-European information industry.'
    },
    {
      id: 'catasto-1427',
      plate: 'FOLIO II · URBAN INEQUALITY & MARRIAGE',
      title: 'The 1427 Florentine Catasto: Marriage Ages & Wealth Concentration',
      subtitle: 'Mean age at first marriage across Florence and its rural contado (1427 Catasto), paired with urban wealth distribution below.',
      source: 'David Herlihy & Christiane Klapisch-Zuber, Tuscans and their Families (Yale University Press, 1985).',
      type: 'bar',
      labels: [
        'Urban Men (First Marriage)',
        'Contado Men (First Marriage)',
        'Contado Women (First Marriage)',
        'Urban Women (First Marriage)'
      ],
      datasets: [
        {
          label: 'Mean Age at First Marriage (Years)',
          data: [30.3, 25.7, 18.4, 17.6],
          role: 'secondary'
        }
      ],
      yTitle: 'Mean Age (Years)',
      takeaway: 'In 1427 Florence, a 12.7-year age gap separated urban grooms (30.3) and brides (17.6), while the wealthiest 1.4% of households (>10,000 florins) held nearly 30% of assessed urban wealth (Gini ~0.79–0.85) and ~14.6% held zero net assets.'
    },
    {
      id: 'italian-city-populations',
      plate: 'FOLIO III · URBAN DEMOGRAPHY',
      title: 'Major Italian City Populations Across Plague & Recovery (1300–1600)',
      subtitle: 'Estimated urban population in thousands from the pre-Black Death peak through the High Renaissance.',
      source: 'Paul Bairoch, La population des villes européennes (1988); Paolo Malanima urban demographic series.',
      type: 'line',
      labels: ['1300', '1400', '1550', '1600'],
      datasets: [
        { label: 'Naples (Thousands)', data: [45, 45, 205, 275], role: 'primary' },
        { label: 'Venice (Thousands)', data: [120, 100, 155, 155], role: 'secondary' },
        { label: 'Milan (Thousands)', data: [100, 75, 95, 120], role: 'accentA' },
        { label: 'Rome (Thousands)', data: [35, 33, 58, 100], role: 'accentB' },
        { label: 'Florence (Thousands)', data: [95, 55, 65, 76], role: 'muted' }
      ],
      yTitle: 'Population (Thousands)',
      takeaway: 'The Black Death halved Florence from ~95,000 to ~55,000, while sixteenth-century Naples and Papal Rome surged past northern communes to 275,000 and 100,000 respectively by 1600.'
    },
    {
      id: 'global-silver-flows',
      plate: 'FOLIO IV · SILVER & GLOBAL EXCHANGE',
      title: 'Estimated Annual Spanish American Silver Output (1501–1650)',
      subtitle: 'Average annual production in metric tons across major mining booms (Potosí 1545, Zacatecas 1546, mercury patio amalgamation).',
      source: 'Ward Barrett, "World Bullion Flows, 1450–1800" (1990); John J. TePaske & Herbert S. Klein, A New World of Gold and Silver.',
      type: 'bar',
      labels: ['1501–1525', '1526–1550', '1551–1575', '1576–1600', '1601–1625', '1626–1650'],
      datasets: [
        {
          label: 'Estimated Annual American Silver (Metric Tons/yr)',
          data: [5, 35, 120, 240, 290, 270],
          role: 'primary'
        }
      ],
      yTitle: 'Metric Tons / Year (Est.)',
      takeaway: 'Following the 1545 Potosí and 1546 Zacatecas discoveries and mercury amalgamation in the 1550s–1570s, American mines supplied ~73–75% of world silver, financing Habsburg wars and Ming China’s silver-tax economy.'
    },
    {
      id: 'polycentric-landmarks',
      plate: 'FOLIO V · POLYCENTRIC CULTURAL CHRONOLOGY',
      title: 'Renaissance Landmarks by Region & Domain (1300–1633)',
      subtitle: 'Distribution of 36 foundational breakthroughs across Italy, Northern Europe, Iberia/Americas, and Afro-Eurasia.',
      source: 'Curated synthesis from Chapters 1–12.',
      type: 'bar',
      labels: ['Italy', 'Northern & Central Europe', 'Iberia & Global Americas', 'Ottoman, Asian & African Worlds'],
      datasets: [
        { label: 'Humanism, Print & Letters', data: [7, 5, 2, 2], role: 'primary' },
        { label: 'Visual Arts, Architecture & Music', data: [7, 4, 1, 2], role: 'secondary' },
        { label: 'Science, Law & Statecraft', data: [4, 4, 3, 3], role: 'accentA' }
      ],
      stacked: true,
      yTitle: 'Landmark Works & Events',
      takeaway: 'While Quattrocento and Cinquecento Italy anchored visual perspective and civic humanism, print, Reformation philology, polyphony, astronomy, and imperial art formed a connected polycentric Renaissance.'
    }
  ],
  timeline: [
    { year: 'c. 1303–1305', chapter: 1, category: 'Art', title: 'Giotto’s Scrovegni (Arena) Chapel', detail: 'Breaks flat Byzantine conventions in Padua with volumetric figures, emotional drama, and spatial illusion.' },
    { year: '1309–1377', chapter: 1, category: 'Politics', title: 'Avignon Papacy', detail: 'Popes reside in southern France, reshaping Italian civic autonomy and fiscal-papal banking networks.' },
    { year: '1321', chapter: 1, category: 'Letters', title: 'Dante Completes the Divine Comedy', detail: 'Elevates Tuscan vernacular into a towering vehicle for theology, politics, and classical memory.' },
    { year: '1345', chapter: 1, category: 'Humanism', title: 'Petrarch Rediscovers Cicero’s Letters', detail: 'Verona discovery launches critical historical distance and Petrarch’s framing of a post-classical "Dark Age."' },
    { year: '1347–1351', chapter: 1, category: 'Crisis', title: 'The Black Death Strikes Europe', detail: 'Kills 35–60% of regional populations, triggering real-wage spikes, urban shrinkage, and labor unrest.' },
    { year: '1377', chapter: 5, category: 'Technology', title: 'Goryeo Korea Prints Jikji in Metal Movable Type', detail: 'Precedes Mainz by 73 years, situating Gutenberg within wider Eurasian print histories.' },
    { year: '1378', chapter: 1, category: 'Politics', title: 'Ciompi Revolt in Florence', detail: 'Unenfranchised wool-carders briefly seize guilds and demand political representation.' },
    { year: '1397', chapter: 4, category: 'Humanism', title: 'Manuel Chrysoloras Teaches Greek in Florence', detail: 'Establishes the first formal chair of Classical Greek in Western Europe since antiquity.' },
    { year: '1401', chapter: 7, category: 'Art', title: 'Florentine Baptistery Doors Competition', detail: 'Ghiberti’s Isaac panel defeats Brunelleschi’s, inaugurating Quattrocento bronze naturalism.' },
    { year: '1417', chapter: 4, category: 'Humanism', title: 'Poggio Bracciolini Recovers Lucretius', detail: 'Finds De rerum natura in a German monastery, reintroducing Epicurean atomism to Europe.' },
    { year: '1420–1436', chapter: 8, category: 'Architecture', title: 'Brunelleschi Builds the Florence Cathedral Dome', detail: 'Spans 45.5 meters without timber centering using double shells and herringbone brickwork.' },
    { year: '1427', chapter: 11, category: 'Society', title: 'The Florentine Catasto Survey', detail: 'Fiscal census of 60,000+ Tuscan households exposes extreme wealth inequality and dowry inflation.' },
    { year: '1434', chapter: 2, category: 'Politics', title: 'Cosimo de’ Medici Returns to Florence', detail: 'Establishes covert Medici hegemony through electoral manipulation and international banking.' },
    { year: '1435', chapter: 7, category: 'Art', title: 'Leon Battista Alberti’s De pictura', detail: 'Codifies mathematical one-point linear perspective and historia narrative painting.' },
    { year: '1440', chapter: 4, category: 'Philology', title: 'Lorenzo Valla Exposes the Donation of Constantine', detail: 'Uses historical linguistics and anachronism analysis to prove the papal charter forged.' },
    { year: 'c. 1450–1455', chapter: 5, category: 'Technology', title: 'Gutenberg’s Movable Metal Type & 42-Line Bible', detail: 'Combines adjustable hand mold, lead-tin-antimony alloy, and oil ink to slash book costs.' },
    { year: '1453', chapter: 4, category: 'Global', title: 'Ottoman Conquest of Constantinople', detail: 'Accelerates Byzantine Greek scholarship westward while Mehmed II sponsors multi-cultural court arts.' },
    { year: '1454', chapter: 2, category: 'Diplomacy', title: 'Peace of Lodi', detail: 'Establishes a fragile balance of power among Venice, Milan, Florence, Rome, and Naples.' },
    { year: '1469–1492', chapter: 2, category: 'Politics', title: 'Lorenzo "Il Magnifico" & Pazzi Survival', detail: 'Florentine golden age of Neoplatonism, sculpture gardens, and balancing diplomacy.' },
    { year: '1486', chapter: 4, category: 'Philosophy', title: 'Pico della Mirandola’s Oration on the Dignity of Man', detail: 'Synthesizes Platonic, Aristotelian, Hermetic, and Kabbalistic traditions around human self-fashioning.' },
    { year: '1492', chapter: 12, category: 'Global', title: 'Columbus Reaches the Caribbean & Expulsion from Spain', detail: 'Triggers the Columbian Exchange while Alhambra Decree disperses Sephardic Jews across the Mediterranean.' },
    { year: '1494', chapter: 2, category: 'Politics', title: 'French Invasion of Italy & Pacioli’s Summa', detail: 'Charles VIII shatters Italian autonomy; same year Luca Pacioli publishes double-entry bookkeeping in Venice.' },
    { year: '1498', chapter: 12, category: 'Global', title: 'Vasco da Gama Reaches Calicut', detail: 'Opens direct Portuguese maritime spice routes into the Indian Ocean.' },
    { year: '1501', chapter: 9, category: 'Music', title: 'Petrucci Prints Harmonice Musices Odhecaton', detail: 'First printed collection of polyphonic music sparks pan-European circulation of Franco-Flemish masters.' },
    { year: '1508–1512', chapter: 7, category: 'Art', title: 'Michelangelo’s Sistine Chapel Ceiling & Raphael’s Stanze', detail: 'High Renaissance monumental painting reaches peak anatomical and compositional synthesis in Rome.' },
    { year: '1511–1516', chapter: 6, category: 'Humanism', title: 'Erasmus’s Praise of Folly & Novum Instrumentum; More’s Utopia', detail: 'Northern Christian humanism pairs satirical critique with Greek textual scholarship.' },
    { year: '1513', chapter: 2, category: 'Political Theory', title: 'Machiavelli Writes The Prince', detail: 'Separates statecraft from Christian moralism, analyzing fortuna, virtù, and civic survival.' },
    { year: '1516', chapter: 11, category: 'Society', title: 'Establishment of the Venetian Ghetto', detail: 'Mandates segregated Jewish residence in Cannaregio while integrating diasporic commerce.' },
    { year: '1517', chapter: 6, category: 'Reformation', title: 'Martin Luther’s 95 Theses', detail: 'Printed German pamphlets turn an academic dispute on indulgences into a continental religious schism.' },
    { year: '1527', chapter: 2, category: 'Politics', title: 'The Sack of Rome', detail: 'Imperial mutineers devastate the papal capital, dispersing artists and marking High Renaissance crisis.' },
    { year: '1543', chapter: 10, category: 'Science', title: 'Vesalius’s Fabrica & Copernicus’s De revolutionibus', detail: 'In one landmark year, empirical human dissection and heliocentric planetary astronomy challenge Galen and Ptolemy.' },
    { year: '1545–1563', chapter: 6, category: 'Reformation', title: 'Council of Trent & Potosí Silver Discovery', detail: 'Catholic Counter-Reformation codifies doctrine and sacred music as Potosí silver reshapes world trade.' },
    { year: '1550–1551', chapter: 12, category: 'Law & Ethics', title: 'The Valladolid Debate', detail: 'Bartolomé de las Casas and Juan Ginés de Sepúlveda clash over Indigenous humanity and imperial conquest.' },
    { year: '1550 / 1568', chapter: 7, category: 'Art History', title: 'Giorgio Vasari’s Lives of the Artists', detail: 'Invents modern art history and canonizes Florence–Rome disegno from Cimabue to Michelangelo.' },
    { year: '1570', chapter: 8, category: 'Architecture', title: 'Palladio’s Four Books of Architecture', detail: 'Illustrated treatise exports Venetian villa proportions to Britain, North America, and beyond.' },
    { year: '1580', chapter: 5, category: 'Literature', title: 'Montaigne Publishes the Essais', detail: 'Invents the skeptical, self-examining personal essay amid France’s Wars of Religion.' },
    { year: '1605 / 1607', chapter: 5, category: 'Culture', title: 'Don Quixote (Part I), L’Orfeo & Ricci-Xu Euclid', detail: 'Cervantes’s modern novel, Monteverdi’s opera, and Ming–Jesuit translation of Euclid overlap in a single half-decade.' },
    { year: '1609–1610', chapter: 10, category: 'Science', title: 'Kepler’s Ellipses & Galileo’s Sidereus Nuncius', detail: 'Telescopic discovery of Jupiter’s moons and elliptical planetary laws dismantle Aristotelian cosmology.' },
    { year: '1628–1633', chapter: 10, category: 'Science', title: 'Harvey’s Blood Circulation & Galileo’s Roman Trial', detail: 'Quantitative physiology triumphs while the Inquisition condemns Galileo’s Dialogue on the Two Chief World Systems.' }
  ]
};
