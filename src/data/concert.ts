/** Reactions fans can send in a concert room (and the landing stage demo). */
export const reactions = ['🔥', '💜', '👏', '✨', '🎤'] as const

/** Core highlights on the stage section (landing page). */
export const features = [
  { icon: 'stage', title: 'Customizable 3D stages & performers', body: 'Design lighting, lasers, particle FX, and holographic artists with lip-sync and live choreography.' },
  { icon: 'vote', title: 'Real-time DJ booth, comms & battles', body: 'Sync Spotify/YouTube/SoundCloud tracks, proximity voice chat, private rooms, polls, and dance battles.' },
  { icon: 'merch', title: 'Holo-tickets, marketplace & AI studio', body: 'Mint animated QR passes, trade gear and dance moves, or generate entire concert worlds with HoloAI.' },
] as const

/** All 10 platform capabilities from the HOLOSTAGE feature roadmap. */
export const platformFeatures = [
  { num: '01', title: 'Customizable 3D Stages', body: 'Design concert environments, lighting, lasers, and particle FX.', href: '/studio?tab=stage', tag: '3D Stage' },
  { num: '02', title: 'Customizable Avatars', body: 'Personalize 3D avatars with outfits, hairstyles, accessories, and expressions.', href: '/studio?tab=avatar', tag: 'Avatar' },
  { num: '03', title: 'Holographic Performers', body: 'Realistic 3D volumetric artists with lip-syncing and interactive modes.', href: '/studio?tab=stage', tag: 'Performer' },
  { num: '04', title: 'Customizable Digital Tickets', body: 'Design animated holographic passes with QR codes and VIP tiers.', href: '/tickets', tag: 'Holo-Pass' },
  { num: '05', title: 'Complete Ticketing System', body: 'Buy, transfer, resell, and manage concert tickets securely.', href: '/tickets', tag: 'Ticketing' },
  { num: '06', title: 'Real-Time Voice & Text Chat', body: 'Proximity WebRTC voice chat, private rooms, and direct messaging.', href: '/concert', tag: 'Comms' },
  { num: '07', title: 'Dance & Movement System', body: 'Perform moves, sync dance squads with friends, and enter battles.', href: '/studio?tab=dance', tag: 'Dance' },
  { num: '08', title: 'Interactive Concert Experience', body: 'Audience-controlled lighting, reactions, song requests, polls, and cheering.', href: '/concert', tag: 'Interactive' },
  { num: '09', title: 'Virtual Marketplace', body: 'Buy and sell outfits, accessories, dance animations, merch, and collectibles.', href: '/marketplace', tag: 'Market' },
  { num: '10', title: 'AI-Powered Customization', body: 'Generate personalized stages, avatars, dances, and audio-reactive FX with AI.', href: '/studio?tab=ai', tag: 'HoloAI' },
] as const
