/*
 * Category 1 — Stock Market Basics (9 lessons).
 * Educational content written for beginner investors in Nepal.
 * Fees, rules and numbers that can change are marked "at the time of writing";
 * learners are always told to confirm with official sources (NEPSE, SEBON, CDSC, their broker).
 * Company names in worked examples are fictional unless stated otherwise.
 */
const { h, p, list, olist, steps, table, example, tip, warning } = require('../blocks');

module.exports = [
  // ------------------------------------------------------------------ 1
  {
    order: 1,
    slug: 'what-is-the-stock-market',
    title: 'What is the Stock Market?',
    estimatedMinutes: 6,
    summary:
      'A simple introduction to the stock market: what it is, why it exists, who takes part and how prices are decided.',
    blocks: [
      h('Introduction'),
      p(
        'A **stock market** is an organised place where people buy and sell **shares** of companies. When you buy a share, you buy a small part of the ownership of that company. Today almost all buying and selling happens electronically, but the idea is the same as a traditional market: buyers and sellers meet and agree on a price.',
      ),
      p(
        'In Nepal, the stock market is the **Nepal Stock Exchange (NEPSE)**. Every listed company share — from commercial banks to hydropower companies — is traded through NEPSE using licensed stock brokers.',
      ),
      h('Why does a stock market exist?'),
      p('The stock market solves two problems at the same time:'),
      list([
        '**Companies need money to grow.** A hydropower company building a new plant needs billions of rupees. Instead of borrowing everything from a bank, it can sell shares to the public.',
        '**People want their savings to grow.** Money kept at home loses value because of inflation. Buying shares lets ordinary people own part of growing businesses and share in their profits.',
      ]),
      p(
        'The stock market connects these two groups. It also lets investors **sell their shares later** to someone else, which is why shares can be turned back into cash (this is called **liquidity**).',
      ),
      h('Who takes part?'),
      table(
        ['Participant', 'Role in Nepal'],
        [
          ['Listed companies', 'Issue shares to raise capital (banks, insurance, hydropower, manufacturing, hotels and more).'],
          ['Investors', 'Individuals and institutions who buy and sell shares.'],
          ['NEPSE', 'The stock exchange that runs the trading system and publishes prices.'],
          ['SEBON', 'Securities Board of Nepal — the regulator that makes rules and protects investors.'],
          ['CDSC', 'CDS and Clearing Ltd. — keeps shares in electronic (Demat) form and settles trades.'],
          ['Stock brokers', 'Licensed firms that place buy and sell orders for investors on NEPSE.'],
          ['Merchant bankers', 'Help companies issue shares (IPO) and manage the application process.'],
        ],
        'The main players in the Nepali stock market.',
      ),
      h('How is a share price decided?'),
      p(
        'Share prices are set by **demand and supply**. If more people want to buy a share than sell it, buyers offer higher prices and the price rises. If more people want to sell, sellers accept lower prices and the price falls.',
      ),
      p('Demand and supply change because of many things, for example:'),
      list([
        'Company results — higher profits usually attract buyers.',
        'Dividends and bonus share announcements.',
        'Interest rates — when bank deposit rates are high, some investors move money out of shares.',
        'Government policy, Nepal Rastra Bank directives and the budget.',
        'News, rumours and overall investor mood (market sentiment).',
      ]),
      example(
        'Price movement in practice',
        'Suppose shares of "Himal Hydropower Ltd." (a fictional company) close at NPR 300. The next day the company announces that its plant produced more electricity than expected. Many investors now want to buy, but existing owners are less willing to sell. Buyers raise their offers to NPR 310, then NPR 320. The price rises because demand became stronger than supply — even though nothing about the share itself changed overnight.',
      ),
      h('Primary market and secondary market'),
      p(
        'Shares are first sold by the company itself in the **primary market** (for example through an IPO). After that, investors trade the shares among themselves in the **secondary market** on NEPSE. The company does not receive money from secondary-market trades. You will learn more in the lesson "IPO and Secondary Market".',
      ),
      warning(
        'Share prices can go down as well as up. A stock market is not a savings account: there is no guaranteed return, and you can lose part or all of the money you invest.',
      ),
    ],
    keyTerms: [
      { term: 'Stock market', definition: 'An organised market where shares of companies are bought and sold.' },
      { term: 'Share', definition: 'A unit of ownership in a company.' },
      { term: 'Liquidity', definition: 'How easily an investment can be turned into cash without a big change in its price.' },
      { term: 'Market sentiment', definition: 'The overall mood of investors — optimistic (bullish) or pessimistic (bearish).' },
    ],
    keyTakeaways: [
      'The stock market connects companies that need capital with investors who want their savings to grow.',
      'In Nepal, shares are traded on NEPSE, regulated by SEBON and settled through CDSC.',
      'Prices are decided by demand and supply, which change with company results, policies and investor mood.',
      'Investing in shares carries risk; prices can fall as well as rise.',
    ],
    related: ['introduction-to-nepse', 'what-are-shares', 'ipo-and-secondary-market'],
  },

  // ------------------------------------------------------------------ 2
  {
    order: 2,
    slug: 'introduction-to-nepse',
    title: 'Introduction to NEPSE',
    estimatedMinutes: 7,
    summary:
      'Learn what the Nepal Stock Exchange is, its history, the institutions around it, trading days, sectors and the NEPSE index.',
    blocks: [
      h('What is NEPSE?'),
      p(
        'The **Nepal Stock Exchange Limited (NEPSE)** is the only stock exchange in Nepal. It provides the system where listed securities — ordinary shares, promoter shares, debentures, mutual fund units and government bonds — are bought and sold.',
      ),
      h('A short history'),
      table(
        ['Year', 'Milestone'],
        [
          ['1976', 'Securities Exchange Centre established to develop the capital market in Nepal.'],
          ['1993', 'The Centre is converted into the Nepal Stock Exchange; the Securities Board of Nepal (SEBON) is set up as regulator.'],
          ['1994', 'NEPSE starts floor trading through licensed brokers.'],
          ['2007', 'Trading moves from the open-outcry floor to an automated electronic system.'],
          ['2011–2012', 'CDS and Clearing Ltd. (CDSC) begins Demat services, so shares are held electronically.'],
          ['2018 onwards', 'Online trading through brokers’ Trade Management System (TMS) becomes widely used.'],
        ],
        'Key milestones in the development of Nepal’s stock market.',
      ),
      h('Institutions around NEPSE'),
      list([
        '**SEBON (Securities Board of Nepal)** — the regulator. It licenses brokers and merchant bankers, approves public issues and enforces rules.',
        '**CDSC (CDS and Clearing Ltd.)** — the central depository. It keeps shares in electronic Demat accounts and handles clearing and settlement. It also runs the **Mero Share** service.',
        '**Depository Participants (DPs)** — banks, brokers and merchant bankers that open Demat accounts for investors on behalf of CDSC.',
        '**Brokers** — the only members allowed to place orders on NEPSE. Investors trade through them, mostly online via TMS.',
        '**Nepal Rastra Bank** — the central bank. Its policies (for example on margin loans and interest rates) strongly affect the market, especially bank shares.',
      ]),
      h('Trading days and hours'),
      p(
        'NEPSE normally trades **Sunday to Thursday**, except public holidays. At the time of writing, there is a short **pre-open session** in the morning followed by **regular trading from about 11:00 AM to 3:00 PM** Nepal time.',
      ),
      tip('Trading hours and rules are changed from time to time. Always check the latest notice on the official NEPSE website before planning a trade.'),
      h('Sectors on NEPSE'),
      p('Listed companies are grouped into sectors. Each sector has its own sub-index, which helps you see which part of the market is rising or falling.'),
      table(
        ['Sector', 'Examples of business'],
        [
          ['Commercial Banks', 'Large "A-class" banks providing loans and deposits nationwide'],
          ['Development Banks', '"B-class" banks, often regional'],
          ['Finance', '"C-class" finance companies'],
          ['Microfinance', 'Small loans, mostly to low-income and rural borrowers'],
          ['Life Insurance / Non-Life Insurance', 'Life policies; vehicle, property and health insurance'],
          ['Hydropower', 'Companies generating and selling electricity'],
          ['Manufacturing and Processing', 'Factories producing goods'],
          ['Hotels and Tourism', 'Hotels and tourism-related businesses'],
          ['Trading', 'Companies that buy and sell goods'],
          ['Investment', 'Companies that invest in other businesses'],
          ['Mutual Funds', 'Funds that pool money from many investors'],
          ['Others', 'Companies that do not fit the groups above, e.g. telecommunications'],
        ],
        'Main NEPSE sectors (the official list may change).',
      ),
      h('The NEPSE Index'),
      p(
        'The **NEPSE Index** is a single number that shows how the overall market is moving. It is calculated from the market values of all listed ordinary shares, using a base value of 100. When most large companies’ prices rise, the index rises; when they fall, the index falls.',
      ),
      example(
        'Reading the index',
        'If the NEPSE Index closes at 2,100 today and 2,142 tomorrow, the market rose by 42 points, or 2% (42 ÷ 2,100 × 100). It does not mean every share rose by 2% — some shares may have fallen — but on average the market moved upward.',
      ),
      p(
        'Besides the main index, NEPSE publishes **sub-indices** for each sector (for example the Banking Sub-Index or Hydropower Sub-Index) and a **Sensitive Index** of selected large companies.',
      ),
      warning(
        'NEPSE Smart Invest uses stored historical data for learning. It is not connected to NEPSE and does not show live prices.',
      ),
    ],
    keyTerms: [
      { term: 'NEPSE', definition: 'Nepal Stock Exchange Limited — the only stock exchange in Nepal.' },
      { term: 'SEBON', definition: 'Securities Board of Nepal — the regulator of the securities market.' },
      { term: 'CDSC', definition: 'CDS and Clearing Ltd. — the central depository that holds shares electronically and settles trades.' },
      { term: 'NEPSE Index', definition: 'A number that represents the overall movement of share prices listed on NEPSE.' },
      { term: 'Sub-index', definition: 'An index that tracks one sector, such as banking or hydropower.' },
    ],
    keyTakeaways: [
      'NEPSE is Nepal’s only stock exchange; SEBON regulates it and CDSC handles Demat and settlement.',
      'Trading usually runs Sunday to Thursday during set hours announced by NEPSE.',
      'Companies are grouped into sectors, each with its own sub-index.',
      'The NEPSE Index summarises the movement of the whole market.',
    ],
    related: ['what-is-the-stock-market', 'broker-and-tms', 'demat-account'],
  },

  // ------------------------------------------------------------------ 3
  {
    order: 3,
    slug: 'what-are-shares',
    title: 'What are Shares?',
    estimatedMinutes: 7,
    summary:
      'Understand what owning a share means, face value versus market price, promoter and ordinary shares, and how shareholders earn returns.',
    blocks: [
      h('Shares = ownership'),
      p(
        'A company’s ownership is divided into many equal units called **shares** (in Nepal often counted in **kitta**). If a company has 1 crore (10,000,000) shares and you own 1,000 of them, you own 0.01% of that company.',
      ),
      p('As a shareholder you have certain rights:'),
      list([
        'A share of the profits the company decides to distribute (**dividends**).',
        'The right to vote at the **Annual General Meeting (AGM)**, for example on electing directors.',
        'The right to receive **rights shares** when the company offers them to existing shareholders.',
        'A claim on the company’s remaining assets if it closes — but only after lenders and other creditors are paid.',
      ]),
      h('Face value and market price'),
      p(
        'In Nepal most ordinary shares have a **face value** (also called par value) of **NPR 100**. This is the value printed when the share is first issued. The **market price** is what buyers are willing to pay today on NEPSE, and it can be very different from the face value.',
      ),
      table(
        ['Term', 'Meaning', 'Example'],
        [
          ['Face value', 'Original issue value of one share', 'NPR 100'],
          ['Market price (LTP)', 'Last traded price on NEPSE', 'NPR 480'],
          ['Book value per share', 'Net worth of the company divided by number of shares', 'NPR 210'],
        ],
        'Three different "values" of the same share (illustrative numbers).',
      ),
      h('Types of shares in Nepal'),
      table(
        ['Type', 'Who holds it', 'Key point'],
        [
          ['Ordinary (public) shares', 'General public', 'Freely traded on NEPSE; what most investors buy.'],
          ['Promoter shares', 'Founders and promoters', 'Usually locked in for a period and traded separately; often cheaper than ordinary shares.'],
          ['Preference shares', 'Investors seeking fixed dividends', 'Receive dividends before ordinary shareholders but usually have no voting rights.'],
        ],
      ),
      h('How shareholders make money'),
      p('There are two main ways to earn a return from shares:'),
      olist([
        '**Dividends** — a part of profit paid out by the company. In Nepal dividends are commonly given as **cash dividends**, **bonus shares** (extra free shares), or both.',
        '**Capital gain** — profit from selling a share for more than you paid. If you buy at NPR 400 and sell at NPR 460, the capital gain is NPR 60 per share (before fees and tax).',
      ]),
      example(
        'Cash dividend and bonus shares',
        'You own 200 shares of a fictional bank, "Everest Commercial Bank". It announces a 10% cash dividend and a 10% bonus share. Because dividends in Nepal are expressed as a percentage of face value (NPR 100), the cash dividend is NPR 10 per share → 200 × 10 = NPR 2,000 (before tax). The 10% bonus gives you 200 × 10% = 20 extra shares, so you will own 220 shares.',
      ),
      tip(
        'After a bonus share is issued, the market price is adjusted downward on the book-closure date, because the same company is now divided into more shares. A bonus share does not automatically make you richer — it is like cutting the same cake into more pieces.',
      ),
      h('Shares and risk'),
      p(
        'Shareholders are owners, so they share in both good and bad times. If a company makes losses, it may pay no dividend and its share price may fall. Lenders (such as depositors and bond holders) are paid before shareholders if a company fails.',
      ),
    ],
    keyTerms: [
      { term: 'Kitta', definition: 'The common Nepali word for a unit of share, e.g. "100 kitta" = 100 shares.' },
      { term: 'Face value', definition: 'The original issue value of a share — NPR 100 for most Nepali ordinary shares.' },
      { term: 'Dividend', definition: 'The part of a company’s profit distributed to shareholders as cash or bonus shares.' },
      { term: 'Bonus share', definition: 'Free extra shares given to existing shareholders from the company’s reserves.' },
      { term: 'Capital gain', definition: 'Profit from selling an investment for more than its purchase price.' },
    ],
    keyTakeaways: [
      'A share is a unit of ownership in a company; owning shares gives rights to dividends and voting.',
      'Face value (usually NPR 100) is different from the market price traded on NEPSE.',
      'Returns come from dividends (cash or bonus) and capital gains.',
      'Shareholders carry the company’s risk and are paid after lenders if it fails.',
    ],
    related: ['what-is-the-stock-market', 'ipo-and-secondary-market', 'how-to-buy-and-sell-shares'],
  },

  // ------------------------------------------------------------------ 4
  {
    order: 4,
    slug: 'ipo-and-secondary-market',
    title: 'IPO and Secondary Market',
    estimatedMinutes: 8,
    summary:
      'How companies first sell shares to the public through an IPO, how allotment works in Nepal, and how shares are later traded in the secondary market.',
    blocks: [
      h('Primary market: where shares are born'),
      p(
        'The **primary market** is where a company sells new shares directly to investors. The money goes to the company. The most common primary-market offer is the **IPO (Initial Public Offering)** — the first time a company sells its shares to the general public.',
      ),
      p('Other primary-market offers in Nepal include:'),
      list([
        '**FPO (Further Public Offering)** — a listed company sells additional shares to the public.',
        '**Right shares** — new shares offered only to existing shareholders, usually at face value.',
        '**Shares for project-affected people** — hydropower companies often reserve part of the IPO for local residents of the project area.',
        '**Shares for Nepali migrant workers** — a quota reserved for Nepalis working abroad with valid labour permits.',
      ]),
      h('How an IPO works in Nepal'),
      steps([
        'The company appoints a **merchant banker** (issue manager) and gets approval from **SEBON**.',
        'The issue is announced with its opening and closing dates, number of shares and price (usually NPR 100 per share for most IPOs).',
        'Investors apply online through **Mero Share** using their bank’s **C-ASBA** registration (CRN). The application amount is **blocked** in their bank account, not withdrawn.',
        'After the issue closes, if applications exceed the shares available (oversubscription), shares are allotted by **lottery**.',
        'Successful applicants receive shares in their Demat account; unsuccessful applicants’ blocked money is released.',
        'The company’s shares are **listed** on NEPSE and trading begins in the secondary market.',
      ]),
      example(
        'Oversubscription and lottery',
        'A fictional company, "Sagarmatha Hydro Ltd.", issues 10 lakh shares to the public. 8 lakh people apply for the minimum 10 shares each, which means 80 lakh shares are demanded — 8 times the shares available. Since every applicant cannot get shares, a lottery picks about 1 in 8 applicants, and each winner receives the minimum lot of 10 shares.',
      ),
      tip(
        'Minimum and maximum application sizes are set for each issue (at the time of writing the minimum for most IPOs is 10 shares). Read the issue prospectus or offer letter before applying.',
      ),
      h('Secondary market: where shares are traded'),
      p(
        'After listing, investors buy and sell shares **with each other** on NEPSE through brokers. This is the **secondary market**. The company does not receive money from these trades; the money goes from the buyer to the seller.',
      ),
      table(
        ['Feature', 'Primary market (IPO)', 'Secondary market (NEPSE)'],
        [
          ['Who sells?', 'The company', 'Other investors'],
          ['Who gets the money?', 'The company', 'The selling investor'],
          ['Price', 'Fixed by the issue (often NPR 100)', 'Changes every trade by demand and supply'],
          ['How to take part', 'Apply on Mero Share with C-ASBA', 'Place orders through a broker’s TMS'],
          ['Guarantee of getting shares', 'No — allotment by lottery if oversubscribed', 'Yes, if a seller accepts your price'],
        ],
        'Primary versus secondary market.',
      ),
      warning(
        'Many new IPO shares rise sharply after listing, but not all do, and early prices can be very volatile. Do not assume an IPO is a guaranteed profit — study the company first.',
      ),
    ],
    keyTerms: [
      { term: 'IPO', definition: 'Initial Public Offering — the first sale of a company’s shares to the general public.' },
      { term: 'FPO', definition: 'Further Public Offering — additional shares sold to the public by an already listed company.' },
      { term: 'Right share', definition: 'New shares offered to existing shareholders in proportion to their holdings.' },
      { term: 'Oversubscription', definition: 'When investors apply for more shares than are available in an issue.' },
      { term: 'Allotment', definition: 'The process of deciding which applicants receive shares, usually by lottery in Nepal.' },
      { term: 'Listing', definition: 'Adding a company’s shares to NEPSE so they can be traded.' },
    ],
    keyTakeaways: [
      'The primary market is where companies sell new shares; the secondary market is where investors trade them.',
      'In Nepal, IPOs are applied for online through Mero Share using C-ASBA; money is blocked, not withdrawn.',
      'Popular IPOs are oversubscribed, so shares are allotted by lottery.',
      'After listing, shares trade on NEPSE through brokers and prices change with demand and supply.',
    ],
    related: ['mero-share', 'crn-and-c-asba', 'how-to-buy-and-sell-shares'],
  },

  // ------------------------------------------------------------------ 5
  {
    order: 5,
    slug: 'demat-account',
    title: 'Demat Account',
    estimatedMinutes: 6,
    summary:
      'What a Demat account is, why every Nepali investor needs one, how to open it with a Depository Participant, and what the BOID number means.',
    blocks: [
      h('What is a Demat account?'),
      p(
        '**Demat** is short for **dematerialised**. Earlier, shares were issued as paper certificates that could be lost, damaged or forged. Today shares are held **electronically** in a Demat account, much like money is held in a bank account.',
      ),
      p(
        'In Nepal, Demat accounts are maintained by **CDS and Clearing Ltd. (CDSC)**. Investors open them through a **Depository Participant (DP)** — usually a bank, a broker or a merchant banker licensed by SEBON.',
      ),
      h('Why you need one'),
      list([
        'To **apply for IPOs** and receive allotted shares.',
        'To **buy and sell** shares on NEPSE — purchased shares are credited to, and sold shares debited from, your Demat account.',
        'To receive **bonus shares** and **right shares** electronically.',
        'To see a reliable record of all your holdings.',
      ]),
      h('How to open a Demat account'),
      steps([
        'Choose a Depository Participant (many banks offer Demat services; some allow online applications).',
        'Fill in the Demat account opening form (KYC — Know Your Customer).',
        'Provide documents: citizenship certificate, recent photo, bank account details, and for minors a birth certificate with guardian details.',
        'Complete verification. Some DPs require a visit; others accept online/video KYC.',
        'Pay the account opening and annual maintenance fees.',
        'Receive your **BOID** number and, if requested, your **Mero Share** login.',
      ]),
      h('Your BOID number'),
      p(
        'After opening, you receive a **16-digit BOID (Beneficiary Owner Identification)** number. The first 8 digits identify the DP, and the last 8 digits identify you. You will need your BOID to apply for IPOs, to open a broker account and to transfer shares.',
      ),
      table(
        ['Part of BOID', 'Example', 'Meaning'],
        [
          ['First 8 digits', '13012345', 'Code of the Depository Participant (e.g. your bank)'],
          ['Last 8 digits', '00098765', 'Your client ID with that DP'],
        ],
        'Structure of a BOID (example digits only).',
      ),
      h('Fees'),
      p(
        'DPs charge a one-time opening fee and an annual maintenance fee for Demat (at the time of writing, about NPR 100 per year). CDSC also charges a small fee when shares are transferred out of your account after you sell (the **DP charge**, around NPR 25 per company per day of selling).',
      ),
      tip('Keep your Demat account active by paying the annual fee. An inactive or blocked Demat account can delay share credits and sales.'),
      warning('Never share your Demat, Mero Share or bank login details with anyone. Brokers and DPs will never ask for your password.'),
    ],
    keyTerms: [
      { term: 'Demat account', definition: 'An electronic account that holds your shares instead of paper certificates.' },
      { term: 'Depository Participant (DP)', definition: 'A bank, broker or merchant banker licensed to open and service Demat accounts.' },
      { term: 'BOID', definition: 'Beneficiary Owner Identification — the 16-digit number that identifies your Demat account.' },
      { term: 'KYC', definition: 'Know Your Customer — identity verification required before opening financial accounts.' },
    ],
    keyTakeaways: [
      'A Demat account holds your shares electronically; you cannot invest on NEPSE without one.',
      'Demat accounts are opened through Depository Participants and maintained by CDSC.',
      'Your 16-digit BOID number identifies your Demat account.',
      'Small annual and transfer fees apply; keep the account active.',
    ],
    related: ['mero-share', 'broker-and-tms', 'crn-and-c-asba'],
  },

  // ------------------------------------------------------------------ 6
  {
    order: 6,
    slug: 'mero-share',
    title: 'Mero Share',
    estimatedMinutes: 6,
    summary:
      'Learn what Mero Share is and how Nepali investors use it to apply for IPOs, check holdings and approve share sales with EDIS.',
    blocks: [
      h('What is Mero Share?'),
      p(
        '**Mero Share** is an online service run by **CDSC** for Demat account holders. It lets you manage your Demat account from your phone or computer without visiting your Depository Participant.',
      ),
      h('What you can do on Mero Share'),
      table(
        ['Feature', 'What it does'],
        [
          ['My ASBA', 'Apply for IPOs, FPOs and right shares, and check application status and results.'],
          ['My Portfolio', 'See your shares and their value at the last closing price.'],
          ['My Details / Bank', 'View your Demat and linked bank information.'],
          ['My Transaction History', 'Track shares credited and debited.'],
          ['My EDIS', 'Approve the transfer of shares you sold (Electronic Delivery Instruction Slip).'],
          ['My Purchase Source (WACC)', 'Enter purchase price details so capital-gains tax is calculated correctly.'],
        ],
        'Main Mero Share features (names may change with updates).',
      ),
      h('Applying for an IPO on Mero Share'),
      steps([
        'Log in to Mero Share with your DP, username and password.',
        'Open **My ASBA** and choose **Apply for Issue**.',
        'Select the open issue and click **Apply**.',
        'Choose your bank account (the one registered for C-ASBA), enter the number of shares and your **CRN**.',
        'Accept the declaration and enter your transaction **PIN** to submit.',
        'Later, check **Application Report** for the allotment result.',
      ]),
      h('Selling shares: EDIS'),
      p(
        'When you sell shares through your broker, the shares must be transferred out of your Demat account. You authorise this transfer on Mero Share using **EDIS** (Electronic Delivery Instruction Slip). If you do not complete EDIS in time, your sale may be closed out and you may face a penalty.',
      ),
      example(
        'A typical sale',
        'On Sunday, Sita sells 50 shares of a fictional finance company through her broker’s TMS. That evening she logs in to Mero Share, opens My EDIS, selects the sold shares and confirms the transfer with her PIN. After settlement, the money (minus fees and tax) reaches her bank account through the broker.',
      ),
      h('WACC and capital-gains tax'),
      p(
        '**WACC (Weighted Average Cost of Capital)** on Mero Share records the average price you paid for your shares. Brokers use it to calculate your capital gain and the tax to deduct when you sell. Make sure the purchase source is updated for shares you bought or received.',
      ),
      tip('Mero Share has an annual fee (about NPR 50 at the time of writing). Renew it so you do not lose access during an IPO.'),
      warning('Use only the official Mero Share website or app. Fake links shared on social media may steal your login and PIN.'),
    ],
    keyTerms: [
      { term: 'Mero Share', definition: 'CDSC’s online service for Demat holders to apply for issues, view holdings and approve transfers.' },
      { term: 'EDIS', definition: 'Electronic Delivery Instruction Slip — online approval to transfer shares you have sold.' },
      { term: 'WACC', definition: 'Weighted average purchase cost of your shares, used to calculate capital-gains tax.' },
    ],
    keyTakeaways: [
      'Mero Share is CDSC’s online platform for managing your Demat account.',
      'You apply for IPOs, FPOs and right shares through My ASBA using your CRN.',
      'After selling shares, approve the transfer with EDIS on time.',
      'Keep your WACC records correct so capital-gains tax is calculated properly.',
    ],
    related: ['crn-and-c-asba', 'demat-account', 'ipo-and-secondary-market'],
  },

  // ------------------------------------------------------------------ 7
  {
    order: 7,
    slug: 'crn-and-c-asba',
    title: 'CRN and C-ASBA',
    estimatedMinutes: 5,
    summary:
      'Understand C-ASBA, the system that blocks money in your bank for share applications, and the CRN number you need to apply.',
    blocks: [
      h('What is ASBA?'),
      p(
        '**ASBA** stands for **Application Supported by Blocked Amount**. When you apply for shares in a public issue, your bank does not take the money immediately. Instead it **blocks** the amount in your account. If you receive shares, the blocked money is used to pay for them. If you do not, the block is removed and the money is free again.',
      ),
      h('What is C-ASBA?'),
      p(
        '**C-ASBA** means **Centralized ASBA**. It connects all participating banks to one central system, so you can apply for any public issue online through Mero Share no matter which bank you use.',
      ),
      h('What is a CRN?'),
      p(
        'When you register for C-ASBA at your bank, the bank gives you a **CRN (Customer Reference Number)**. Mero Share asks for this number every time you apply for an issue, to confirm that your bank account is registered for C-ASBA.',
      ),
      h('How to get a CRN'),
      steps([
        'Make sure you have a bank account and a Demat account in the same name.',
        'Visit your bank (or use its online form, if available) and request C-ASBA registration.',
        'Provide your Demat BOID and identification documents.',
        'The bank registers you and gives you a CRN, usually by SMS or email.',
        'Link that bank account in Mero Share. You are now ready to apply for IPOs.',
      ]),
      table(
        ['Step in an IPO', 'What happens to your money'],
        [
          ['You apply for 10 shares at NPR 100', 'NPR 1,000 is blocked in your bank account'],
          ['Allotment result: shares received', 'NPR 1,000 is debited; 10 shares arrive in your Demat'],
          ['Allotment result: not received', 'The block is released; NPR 1,000 is available again'],
        ],
        'How blocked amounts work.',
      ),
      tip('Keep enough balance in your account before applying. If the bank cannot block the full amount, your application is rejected.'),
    ],
    keyTerms: [
      { term: 'ASBA', definition: 'Application Supported by Blocked Amount — application money is blocked, not withdrawn.' },
      { term: 'C-ASBA', definition: 'Centralized ASBA — a central system connecting banks for online share applications.' },
      { term: 'CRN', definition: 'Customer Reference Number given by your bank after C-ASBA registration.' },
    ],
    keyTakeaways: [
      'ASBA blocks your application money instead of withdrawing it.',
      'C-ASBA lets you apply for public issues online from any participating bank.',
      'You need a CRN from your bank to apply through Mero Share.',
    ],
    related: ['mero-share', 'ipo-and-secondary-market', 'demat-account'],
  },

  // ------------------------------------------------------------------ 8
  {
    order: 8,
    slug: 'broker-and-tms',
    title: 'Broker and TMS',
    estimatedMinutes: 6,
    summary:
      'Why you need a licensed broker to trade on NEPSE, how the online Trade Management System (TMS) works, and how collateral and settlement are handled.',
    blocks: [
      h('Why do you need a broker?'),
      p(
        'Individual investors cannot place orders on NEPSE directly. Only **licensed stock brokers** (members of NEPSE) can. Each broker has a number (for example "Broker No. 58") and is licensed by SEBON.',
      ),
      h('What is TMS?'),
      p(
        'The **Trade Management System (TMS)** is NEPSE’s online trading platform. Every broker has its own TMS website (with an address like *tmsXX.nepsetms.com.np*, where XX is the broker number). Through TMS you can place buy and sell orders yourself, view market depth and track your orders.',
      ),
      h('Opening a broker account'),
      steps([
        'Choose a broker (consider location, service quality and online support).',
        'Complete the broker’s KYC form with your citizenship, Demat BOID and bank details.',
        'Sign the client agreement.',
        'Receive your **client code** and **TMS login**.',
        'Deposit **collateral** (funds) to get a buying limit in TMS.',
      ]),
      h('Collateral and buying limit'),
      p(
        'Before you can buy, most brokers require **collateral** — money you deposit with the broker. TMS gives you a **buying limit** based on that collateral. For example, if you deposit NPR 50,000, your limit may allow you to buy shares worth that amount (rules vary by broker).',
      ),
      h('Settlement'),
      p(
        'A trade is not complete the moment it is matched. **Settlement** is the process where the buyer pays and the seller delivers shares. At the time of writing NEPSE follows **T+2 settlement**: trades are settled two working days after the trade day (T).',
      ),
      table(
        ['Day', 'Buyer', 'Seller'],
        [
          ['T (trade day)', 'Order matched; pays broker (or uses collateral)', 'Order matched; completes EDIS on Mero Share'],
          ['T+1', 'Settlement in process', 'Settlement in process'],
          ['T+2', 'Shares credited to Demat', 'Money credited by broker (after fees and tax)'],
        ],
        'Simplified T+2 settlement timeline (rules may change).',
      ),
      h('Broker commission'),
      p(
        'Brokers charge a **commission** on every buy and sell, as a percentage of the trade amount. The percentage gets smaller for larger trades. There is also a **SEBON fee** and, when selling, a **DP charge** and **capital-gains tax**. The lesson "How to Buy and Sell Shares" shows a full cost calculation.',
      ),
      warning('Use only your broker’s official TMS address. Never let anyone else trade from your TMS account.'),
    ],
    keyTerms: [
      { term: 'Stock broker', definition: 'A licensed NEPSE member that places buy and sell orders for investors.' },
      { term: 'TMS', definition: 'Trade Management System — NEPSE’s online platform used through each broker.' },
      { term: 'Collateral', definition: 'Funds deposited with a broker that determine your buying limit.' },
      { term: 'Settlement (T+2)', definition: 'Completing a trade by exchanging money and shares two working days after the trade.' },
    ],
    keyTakeaways: [
      'Only licensed brokers can place orders on NEPSE; investors trade through them.',
      'TMS is the online system for placing orders via your broker.',
      'Brokers give a buying limit based on collateral you deposit.',
      'Trades settle on a T+2 basis at the time of writing; sellers must complete EDIS.',
    ],
    related: ['how-to-buy-and-sell-shares', 'demat-account', 'mero-share'],
  },

  // ------------------------------------------------------------------ 9
  {
    order: 9,
    slug: 'how-to-buy-and-sell-shares',
    title: 'How to Buy and Sell Shares',
    estimatedMinutes: 9,
    summary:
      'A complete walk-through of buying and selling shares on NEPSE: placing orders in TMS, order types, price limits, and calculating fees, tax and profit.',
    blocks: [
      h('Before you start'),
      p('To buy and sell shares on NEPSE, you need all of these:'),
      olist([
        'A bank account.',
        'A Demat account (with BOID) and Mero Share access.',
        'A broker account with TMS login.',
        'Collateral deposited with the broker (for buying).',
      ]),
      h('Buying shares in TMS'),
      steps([
        'Log in to your broker’s TMS.',
        'Open the **Buy** order form and enter the company **symbol** (e.g. a fictional "HHL").',
        'Enter the **quantity** (number of shares) and the **price** you are willing to pay.',
        'Check the order value against your buying limit and submit.',
        'If a seller accepts your price, the order is **executed** (matched). Otherwise it waits in the order book until it is matched, cancelled or the day ends.',
        'Pay the broker (if required) and wait for settlement — shares arrive in your Demat account.',
      ]),
      h('Selling shares in TMS'),
      steps([
        'Log in to TMS and open the **Sell** order form.',
        'Enter the symbol, quantity (you can only sell shares you own) and your asking price.',
        'Submit the order and wait for it to match.',
        'The same day, approve the transfer on **Mero Share → My EDIS**.',
        'After settlement, the broker pays the amount (minus fees and tax) to your bank account.',
      ]),
      h('Order types and price limits'),
      list([
        '**Limit order** — you set the exact price. It executes only at that price or better. This is the normal order type for most investors.',
        '**Daily price limit (circuit)** — at the time of writing, an individual share cannot move more than about **±10%** from its previous closing price in one day. Orders outside this range are rejected.',
        '**Lot size** — regular orders are placed in normal lots; very small quantities (odd lots) may follow separate rules.',
      ]),
      h('Costs of buying and selling'),
      p(
        'Every trade has costs. The rates below are **educational assumptions based on rates published at the time of writing**; always check the latest rates with SEBON and your broker.',
      ),
      table(
        ['Cost', 'When', 'Rate (educational assumption)'],
        [
          ['Broker commission', 'Buy and sell', '0.36% up to NPR 50,000; 0.33% up to 5 lakh; 0.31% up to 20 lakh; 0.27% up to 1 crore; 0.24% above (minimum NPR 10)'],
          ['SEBON fee', 'Buy and sell', '0.015% of the trade amount'],
          ['DP charge', 'Sell only', 'NPR 25 per company per day'],
          ['Capital-gains tax (individuals)', 'Sell only, on profit', '7.5% if held 365 days or less; 5% if held more than 365 days'],
        ],
        'Trading costs used for examples on this platform.',
      ),
      example(
        'Complete buy-and-sell calculation',
        'Ram buys 100 shares of fictional "HHL" at NPR 400. Purchase amount = NPR 40,000. Commission 0.36% = NPR 144. SEBON fee 0.015% = NPR 6. Total cost = 40,000 + 144 + 6 = NPR 40,150, so his cost per share is NPR 401.50.\n\nEight months later he sells all 100 shares at NPR 460. Sale amount = NPR 46,000. Commission 0.36% = NPR 165.60. SEBON fee = NPR 6.90. DP charge = NPR 25. Amount before tax = 46,000 − 165.60 − 6.90 − 25 = NPR 45,802.50.\n\nProfit before tax = 45,802.50 − 40,150 = NPR 5,652.50. He held the shares for less than 365 days, so capital-gains tax is 7.5% × 5,652.50 = NPR 423.94. Net profit ≈ NPR 5,228.56 — a return of about 13% on NPR 40,150.',
      ),
      tip(
        'Notice that the share price rose by NPR 60 (15%), but Ram’s net return was about 13% after commission, fees and tax. Always include costs when judging whether a trade is worth it.',
      ),
      h('Practise first'),
      p(
        'You can practise placing buy and sell orders without any risk in the **Virtual Trading** module of NEPSE Smart Invest. It uses simulated money and historical prices, and applies the same kind of fee calculation shown above.',
      ),
      warning(
        'Never invest money you need for daily expenses, rent or emergencies. Avoid buying shares just because of rumours on social media.',
      ),
    ],
    keyTerms: [
      { term: 'Symbol', definition: 'The short code that identifies a company on NEPSE, e.g. NABIL for Nabil Bank.' },
      { term: 'Limit order', definition: 'An order to buy or sell at a specific price or better.' },
      { term: 'Order book', definition: 'The list of waiting buy and sell orders for a share.' },
      { term: 'Circuit (price limit)', definition: 'The maximum a share price may rise or fall in one trading day.' },
      { term: 'Commission', definition: 'The fee charged by a broker on each buy or sell order.' },
    ],
    keyTakeaways: [
      'You need a bank account, Demat with Mero Share, and a broker TMS account to trade.',
      'Buy and sell orders are placed in TMS; sellers must approve EDIS on Mero Share.',
      'Daily price limits restrict how far a share can move in one day.',
      'Commission, SEBON fee, DP charge and capital-gains tax reduce your actual profit — always calculate them.',
    ],
    related: ['broker-and-tms', 'mero-share', 'what-are-shares'],
  },
];
