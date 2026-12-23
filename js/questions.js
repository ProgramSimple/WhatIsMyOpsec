/*
 * What is my Opsec Level? — question bank (pure data, no DOM).
 *
 * Every question is single-choice. Each option is worth 0–10 points, and every
 * question has exactly one best answer worth 10, so a perfect run is LEVEL 100.
 * `weight` (1–3) says how much the question matters to the final level.
 * `tip` is the open-source upgrade path shown when the answer isn't the best one.
 */
(function (root) {
  'use strict';

  var OPSEC = (root.OPSEC = root.OPSEC || {});

  /* Optional public address of the site. When set, it is printed on the share card. */
  OPSEC.SITE_URL = '';

  OPSEC.CATEGORIES = [
    { id: 'system', label: 'SYSTEM' },
    { id: 'browsing', label: 'BROWSING' },
    { id: 'comms', label: 'COMMS' },
    { id: 'access', label: 'ACCESS' },
    { id: 'network', label: 'NETWORK' },
    { id: 'data', label: 'DATA' },
    { id: 'apps', label: 'APPS' },
    { id: 'identity', label: 'IDENTITY' }
  ];

  /* Ranks cover 0–100 with no gaps. */
  OPSEC.RANKS = [
    { min: 0, max: 14, title: 'GLASS HOUSE', line: 'Everyone can see in. Data brokers send you thank-you cards.', color: '#ff3b5c' },
    { min: 15, max: 29, title: 'OPEN BOOK', line: 'Ad networks know you better than your friends do.', color: '#ff7a3d' },
    { min: 30, max: 44, title: 'SCRIPT KIDDIE', line: 'You know privacy exists. Big Tech still holds the keys.', color: '#ffb800' },
    { min: 45, max: 59, title: 'OPERATIVE', line: 'Some doors are locked. A few windows are wide open.', color: '#c8ff3a' },
    { min: 60, max: 74, title: 'SHADOW', line: 'Hard to track. The trackers have to work for it.', color: '#39ff6a' },
    { min: 75, max: 89, title: 'PHANTOM', line: 'Barely there. Your footprint is a rumor.', color: '#00e5ff' },
    { min: 90, max: 100, title: 'GHOST', line: 'Profile not found. Do you even exist?', color: '#e8fff0' }
  ];

  OPSEC.QUESTIONS = [
    /* ---------------------------------------------------------------- SYSTEM */
    {
      id: 'desktop-os',
      category: 'system',
      weight: 3,
      prompt: 'Which operating system runs on your main computer?',
      why: 'Your OS sees everything you do. Some send usage data home by default, while open-source ones can be checked by anyone.',
      options: [
        { label: 'Windows', note: 'default settings', points: 1 },
        { label: 'ChromeOS', note: 'Chromebook signed in to Google', points: 1 },
        { label: 'Windows, tweaked for privacy', note: 'local account, telemetry and ads turned down', points: 2 },
        { label: 'macOS', points: 3 },
        { label: 'Mainstream Linux', note: 'Ubuntu, Fedora, Linux Mint, Pop!_OS…', points: 7 },
        { label: 'Linux or BSD I hardened myself', note: 'firewall, minimal services, sandboxing', points: 8 },
        { label: 'Qubes OS, Tails or Whonix', points: 10 }
      ],
      tip: 'Try a mainstream Linux like Fedora, Linux Mint or Ubuntu (all open source). For high-risk work, look at Qubes OS or Tails.'
    },
    {
      id: 'phone-os',
      category: 'system',
      weight: 3,
      prompt: 'Which operating system is on your phone?',
      why: 'Your phone carries your location, contacts and messages 24/7. Stock Android is built around Google services; iOS shares less with advertisers but is closed source.',
      options: [
        { label: 'Android with Google services', note: 'Samsung, Pixel, Xiaomi, Motorola…', points: 2 },
        { label: 'iPhone (iOS)', points: 4 },
        { label: 'Linux phone', note: 'postmarketOS, Ubuntu Touch, Mobian…', points: 6 },
        { label: 'De-Googled Android', note: 'LineageOS or /e/OS without Google apps', points: 7 },
        { label: 'No smartphone', note: 'basic phone or none', points: 8 },
        { label: 'GrapheneOS', points: 10 }
      ],
      tip: 'GrapheneOS (open source, runs on Google Pixel phones) is the gold standard. A de-Googled Android like LineageOS without Google apps is a solid step too.'
    },
    {
      id: 'disk-encryption',
      category: 'system',
      weight: 2,
      prompt: "Is your computer's storage encrypted?",
      why: 'If your laptop is lost or stolen, encryption is the only thing between a stranger and all of your files.',
      options: [
        { label: "No / I don't know", points: 0 },
        { label: 'BitLocker or FileVault', note: 'recovery key saved in my Microsoft or Apple account', points: 6 },
        { label: 'BitLocker or FileVault', note: 'recovery key kept offline, not in the cloud', points: 8 },
        { label: 'LUKS or VeraCrypt', note: 'open-source full-disk encryption', points: 10 }
      ],
      tip: 'Turn on full-disk encryption: LUKS on Linux or VeraCrypt (open source) on Windows. At the very least, use BitLocker/FileVault and keep the recovery key offline.'
    },
    {
      id: 'updates',
      category: 'system',
      weight: 2,
      prompt: 'How quickly do you install system and app updates?',
      why: 'Most real-world hacks use security holes that already have a fix. Updates close them.',
      options: [
        { label: 'I postpone them as long as I can', points: 0 },
        { label: 'Eventually, when I get around to it', points: 5 },
        { label: 'Automatically, or within a few days', points: 10 }
      ],
      tip: 'Turn on automatic updates for your OS, browser and apps, and restart when they ask.'
    },

    /* -------------------------------------------------------------- BROWSING */
    {
      id: 'browser',
      category: 'browsing',
      weight: 3,
      prompt: 'Which web browser do you use the most?',
      why: 'Your browser is your window to the web, and the main target for trackers and fingerprinting.',
      options: [
        { label: 'Google Chrome', points: 1 },
        { label: 'Microsoft Edge or Opera', points: 1 },
        { label: 'Safari', points: 4 },
        { label: 'Firefox', note: 'default settings', points: 5 },
        { label: 'Brave', points: 7 },
        { label: 'LibreWolf, Mullvad Browser or hardened Firefox', note: 'e.g. arkenfox user.js', points: 9 },
        { label: 'Tor Browser', points: 10 }
      ],
      tip: 'Switch to Brave, Mullvad Browser or LibreWolf (open source, tracker blocking built in), and use Tor Browser when anonymity really matters.'
    },
    {
      id: 'search',
      category: 'browsing',
      weight: 2,
      prompt: 'Which search engine do you use?',
      why: 'Your searches reveal your health, money, worries and plans. The big search engines tie them to your profile.',
      options: [
        { label: 'Google, Bing or Yahoo', points: 1 },
        { label: 'An AI chatbot', note: 'ChatGPT, Gemini, Copilot…', points: 1 },
        { label: 'DuckDuckGo, Brave Search, Startpage or Mojeek', points: 7 },
        { label: 'SearXNG', note: 'open-source metasearch, self-hosted or a trusted instance', points: 10 }
      ],
      tip: "Use a search engine that doesn't profile you, like DuckDuckGo, Brave Search, Startpage or Mojeek, or run SearXNG (open source)."
    },
    {
      id: 'blocking',
      category: 'browsing',
      weight: 2,
      prompt: 'Do you block ads and trackers?',
      why: 'Ads and trackers follow you from site to site to build a profile. Blocking them also makes pages faster and safer.',
      options: [
        { label: 'No', points: 0 },
        { label: "Only my browser's built-in protection", points: 4 },
        { label: 'uBlock Origin or Brave Shields', points: 8 },
        { label: 'uBlock Origin or Brave Shields, plus Pi-hole or AdGuard Home', note: 'blocking for the whole home network', points: 10 }
      ],
      tip: 'Install uBlock Origin (open source) in a Firefox-based browser, or use Brave Shields; Chrome now only allows the weaker uBlock Origin Lite. For your whole network, add Pi-hole or AdGuard Home.'
    },

    /* ----------------------------------------------------------------- COMMS */
    {
      id: 'messaging',
      category: 'comms',
      weight: 3,
      prompt: 'Which messaging app do you use most for private chats?',
      why: 'Without end-to-end encryption, the company (and anyone who hacks or subpoenas it) can read your chats.',
      options: [
        { label: 'Regular SMS text messages', points: 0 },
        { label: 'Discord, Snapchat or Instagram DMs', points: 1 },
        { label: 'Telegram', note: 'not end-to-end encrypted by default', points: 2 },
        { label: 'WhatsApp, iMessage or Messenger', note: 'encrypted, but closed source and Big Tech', points: 5 },
        { label: 'Element (Matrix)', points: 7 },
        { label: 'Signal', points: 9 },
        { label: 'SimpleX Chat or Briar', note: 'no phone number at all', points: 10 }
      ],
      tip: 'Move private chats to Signal (open source, end-to-end encrypted by default). SimpleX Chat and Briar go further: no phone number needed at all.'
    },
    {
      id: 'email',
      category: 'comms',
      weight: 2,
      prompt: 'Who provides your main email?',
      why: 'Your email is the master key to most of your accounts, and big providers profile what goes through it.',
      options: [
        { label: 'Gmail, Outlook, Yahoo or iCloud', points: 1 },
        { label: 'Mailbox.org or Posteo', note: 'privacy-focused providers', points: 6 },
        { label: 'Proton Mail or Tuta', note: 'open-source apps, encrypted mailbox', points: 10 }
      ],
      tip: "Switch to Proton Mail or Tuta: open-source apps, and your mailbox is stored encrypted so the provider can't read it."
    },

    /* ---------------------------------------------------------------- ACCESS */
    {
      id: 'passwords',
      category: 'access',
      weight: 3,
      prompt: 'How do you manage your passwords?',
      why: 'When one site leaks, attackers try that same password on every other site (credential stuffing).',
      options: [
        { label: 'I reuse the same few passwords', points: 0 },
        { label: 'Unique ones I memorise or write down', points: 3 },
        { label: 'Saved in my browser', points: 5 },
        { label: 'A closed-source password manager', note: '1Password, LastPass, Dashlane…', points: 7 },
        { label: 'Bitwarden, KeePassXC or Proton Pass', note: 'open-source password managers', points: 10 }
      ],
      tip: 'Use an open-source password manager such as Bitwarden, KeePassXC or Proton Pass, with a unique random password for every account.'
    },
    {
      id: 'twofa',
      category: 'access',
      weight: 3,
      prompt: 'How do you use two-factor authentication (2FA)?',
      why: '2FA stops most account takeovers even when your password leaks. SMS codes can be stolen with SIM-swap attacks.',
      options: [
        { label: "I don't use 2FA", points: 0 },
        { label: 'Codes sent by SMS', points: 3 },
        { label: 'Google Authenticator, Microsoft Authenticator or Authy', points: 6 },
        { label: 'Aegis, 2FAS or Ente Auth', note: 'open-source authenticator apps', points: 8 },
        { label: 'Hardware security keys or passkeys', note: 'YubiKey, Nitrokey…', points: 10 }
      ],
      tip: 'Use an open-source authenticator like Aegis, 2FAS or Ente Auth, and a hardware key (YubiKey, Nitrokey) or passkeys for your most important accounts.'
    },

    /* --------------------------------------------------------------- NETWORK */
    {
      id: 'vpn',
      category: 'network',
      weight: 2,
      prompt: 'Do you use a VPN or Tor?',
      why: 'Your internet provider and every site you visit can see your IP address, which points to your home. Many free VPNs make money by selling your data.',
      options: [
        { label: 'A free VPN or proxy app', note: "not Proton VPN's free plan", points: 0 },
        { label: 'No VPN', points: 2 },
        { label: 'A big-brand VPN', note: 'NordVPN, ExpressVPN, Surfshark…', points: 5 },
        { label: 'Mullvad, IVPN or Proton VPN', note: 'open-source apps, audited no-logs', points: 9 },
        { label: 'Tor for sensitive stuff, plus a trusted VPN', points: 10 }
      ],
      tip: 'Use a no-logs VPN with open-source apps and public audits, such as Mullvad, IVPN or Proton VPN, and Tor Browser when you need real anonymity.'
    },
    {
      id: 'dns',
      category: 'network',
      weight: 1,
      prompt: 'Which DNS do your devices use?',
      why: "Every site you visit starts with a DNS lookup. By default your internet provider can see and log that whole list. If you're not sure, pick the first answer.",
      options: [
        { label: "My internet provider's default / I don't know", points: 1 },
        { label: 'Google (8.8.8.8) or Cloudflare (1.1.1.1)', note: 'not encrypted', points: 4 },
        { label: "Encrypted DNS, or my VPN's DNS", note: 'DNS-over-HTTPS/TLS to Quad9, Mullvad DNS, NextDNS…', points: 8 },
        { label: 'Self-hosted Pi-hole, AdGuard Home or Unbound', points: 10 }
      ],
      tip: 'Turn on encrypted DNS (DNS-over-HTTPS or DNS-over-TLS) with a privacy-respecting resolver like Quad9 or Mullvad DNS, or run your own Pi-hole or AdGuard Home.'
    },

    /* ------------------------------------------------------------------ DATA */
    {
      id: 'cloud',
      category: 'data',
      weight: 2,
      prompt: 'Where do you keep your photos, files and backups?',
      why: 'Regular cloud storage can be scanned by the provider, handed over on request, or exposed in a breach.',
      options: [
        { label: 'Google Drive/Photos, iCloud, OneDrive or Dropbox', points: 2 },
        { label: 'End-to-end encrypted cloud', note: 'Proton Drive, Ente, Filen, iCloud with Advanced Data Protection', points: 8 },
        { label: 'Normal cloud, but I encrypt files first', note: 'Cryptomator, VeraCrypt', points: 9 },
        { label: 'Self-hosted or local only', note: 'Nextcloud, Syncthing, my own drives', points: 10 }
      ],
      tip: 'Use end-to-end encrypted storage such as Proton Drive or Ente, encrypt files before uploading with Cryptomator, or sync privately with Syncthing or Nextcloud.'
    },
    {
      id: 'docs',
      category: 'data',
      weight: 1,
      prompt: 'What do you write documents and notes in?',
      why: 'Online office suites keep your writing on someone else’s servers, often readable by the company.',
      options: [
        { label: 'Google Docs, Microsoft 365 online or Notion', points: 2 },
        { label: 'Offline, but closed-source apps', note: 'Microsoft Office desktop, Obsidian, Pages…', points: 5 },
        { label: 'LibreOffice, OnlyOffice, CryptPad, Joplin or Standard Notes', note: 'open source', points: 10 }
      ],
      tip: 'Try LibreOffice or OnlyOffice for documents, CryptPad for encrypted collaboration, and Joplin or Standard Notes for notes, all open source.'
    },

    /* ------------------------------------------------------------------ APPS */
    {
      id: 'app-sources',
      category: 'apps',
      weight: 2,
      prompt: 'Where do you get most of your apps?',
      why: 'Cracked or modded apps are one of the most common ways to get malware. With open-source apps, anyone can check the code.',
      options: [
        { label: 'Random websites, cracked or modded apps', points: 0 },
        { label: 'Official stores only', note: 'Google Play, App Store, Microsoft Store', points: 5 },
        { label: 'Open-source first', note: 'F-Droid, Obtainium, Linux repos, Flathub', points: 10 }
      ],
      tip: "Get apps from F-Droid or Obtainium on Android and from your Linux distro's repos or Flathub on desktop, and prefer open-source apps."
    },
    {
      id: 'maps',
      category: 'apps',
      weight: 1,
      prompt: 'Which maps / navigation app do you use?',
      why: 'Map apps learn where you live, work and go every day, and big providers tie that to your account.',
      options: [
        { label: 'Google Maps or Waze', points: 1 },
        { label: 'Apple Maps', points: 5 },
        { label: 'OsmAnd or Organic Maps', note: 'open source, OpenStreetMap, works offline', points: 10 }
      ],
      tip: 'Try OsmAnd or Organic Maps: open source, based on OpenStreetMap, and they work offline with no account.'
    },
    {
      id: 'permissions',
      category: 'apps',
      weight: 1,
      prompt: 'How do you handle app permissions (location, mic, camera, contacts)?',
      why: 'Apps with location, contacts or microphone access often share that data with ad networks and data brokers.',
      options: [
        { label: 'I allow whatever apps ask for', points: 0 },
        { label: 'I deny the obviously creepy ones', points: 5 },
        { label: 'I review every permission', note: 'approximate location, "only while using", ad tracking off', points: 10 }
      ],
      tip: 'Review app permissions, use "only while using" and approximate location, and turn off or delete your advertising ID.'
    },

    /* -------------------------------------------------------------- IDENTITY */
    {
      id: 'signup-email',
      category: 'identity',
      weight: 2,
      prompt: 'Which email address do you give websites when you sign up?',
      why: 'One email everywhere lets data brokers link all of your accounts together, and makes you an easy phishing target.',
      options: [
        { label: 'My main email, everywhere', points: 1 },
        { label: 'A separate "junk" email account', points: 5 },
        { label: 'A unique alias for every site', note: 'SimpleLogin, addy.io, Firefox Relay…', points: 10 }
      ],
      tip: 'Use email aliases: SimpleLogin and addy.io (both open source) give every site its own address that forwards to you.'
    },
    {
      id: 'usernames',
      category: 'identity',
      weight: 2,
      prompt: 'Do you use the same username across sites?',
      why: 'Reuse one handle and anyone can search it to find every account you have. That is step one of doxxing.',
      options: [
        { label: 'Same handle everywhere, and it is (close to) my real name', points: 0 },
        { label: 'Same handle everywhere, but not my real name', points: 3 },
        { label: 'A few different ones', points: 6 },
        { label: 'A unique one per site, nothing links back to me', points: 10 }
      ],
      tip: 'Use a different username for every site or community, and keep your real name out of them.'
    },
    {
      id: 'social',
      category: 'identity',
      weight: 2,
      prompt: 'How public is your social media?',
      why: 'Public posts reveal your face, school, friends and the places you go: a goldmine for stalkers and scammers.',
      options: [
        { label: 'Public, with my real name, face or school', points: 0 },
        { label: 'Real name, but private / friends only', points: 4 },
        { label: 'Pseudonymous, nothing personal', points: 8 },
        { label: 'No social media', points: 10 }
      ],
      tip: 'Make old accounts private or delete them, remove your real name, school and location, and post under a pseudonym.'
    }
  ];
})(typeof window !== 'undefined' ? window : this);
