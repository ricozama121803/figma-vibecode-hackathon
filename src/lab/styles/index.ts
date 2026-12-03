import type { ComponentType } from 'react'
import { PROMPTS, type StyleId } from './prompts'
import ClayStyle from './Clay'
import GlassStyle from './Glass'
import BrutalStyle from './Brutal'
import EditorialStyle from './Editorial'
import SwissStyle from './Swiss'
import SkeuoStyle from './Skeuo'
import BentoStyle from './Bento'
import TerminalStyle from './Terminal'
import MaterialStyle from './Material'
import IndustrialStyle from './Industrial'
import BauhausStyle from './Bauhaus'
import NeumorphStyle from './Neumorph'
import RetroFutureStyle from './RetroFuture'
import CyberpunkStyle from './Cyberpunk'
import FlatStyle from './Flat'
import ViceSunsetStyle from './ViceSunset'

export type StyleEntry = {
  id: StyleId
  num: string
  name: string
  /** Quick-selection hint from the playbook. */
  bestFor: string
  prompt: string
  Component: ComponentType
}

const entry = (id: StyleId, num: string, name: string, bestFor: string, Component: ComponentType): StyleEntry => ({
  id,
  num,
  name,
  bestFor,
  prompt: PROMPTS[id],
  Component,
})

/** Ordered like the playbook. To add a style: create src/styles/<Name>.tsx using useLoginForm(), add a prompt, add a line here. */
export const styles: StyleEntry[] = [
  entry('swiss', '01', 'Swiss', 'Polished SaaS', SwissStyle),
  entry('brutal', '02', 'Neobrutalism', 'Bold demo', BrutalStyle),
  entry('glass', '03', 'Glassmorphism', 'Futuristic', GlassStyle),
  entry('skeuo', '04', 'Skeuomorphism', 'Tactile controls', SkeuoStyle),
  entry('bento', '05', 'Bento Grid', 'Modular dashboards', BentoStyle),
  entry('editorial', '06', 'Editorial', 'Content-heavy sites', EditorialStyle),
  entry('terminal', '07', 'Terminal', 'Developer tools', TerminalStyle),
  entry('material', '08', 'Material 3', 'Polished SaaS', MaterialStyle),
  entry('industrial', '09', 'Industrial', 'Developer tools', IndustrialStyle),
  entry('clay', '10', 'Claymorphism', 'Friendly education (from Figma Make)', ClayStyle),
  entry('bauhaus', '11', 'Bauhaus', 'Bold demo', BauhausStyle),
  entry('neumorph', '12', 'Neumorphism', 'Tactile controls', NeumorphStyle),
  entry('retro', '13', 'Retro Futurism', 'Futuristic', RetroFutureStyle),
  entry('cyberpunk', '14', 'Cyberpunk', 'Futuristic', CyberpunkStyle),
  entry('flat', '15', 'Flat', 'Polished SaaS', FlatStyle),
  entry('sunset', '16', 'Neon Sunset', 'Game vibe (GTA VI-inspired)', ViceSunsetStyle),
]
