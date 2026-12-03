/** Reactions fans can send in a concert room (and the landing stage demo). */
export const reactions = ['🔥', '💜', '👏', '✨', '🎤'] as const

/** What HOLOSTAGE actually does (landing page). */
export const features = [
  { icon: 'stage', title: 'Scan-in concert rooms', body: 'Every concert gets its own QR and code. Phones that scan in appear as hologram fans in the crowd.' },
  { icon: 'vote', title: 'A real DJ booth', body: 'Load any public Spotify playlist and pick tracks. Every device in the room plays what the DJ plays.' },
  { icon: 'merch', title: 'Your promos on every screen', body: 'Spotlight a promo, merch drop or sponsor on every phone and the projector, or run them as a ticker.' },
] as const
