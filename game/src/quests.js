// Quest definitions and the quest state machine for Kepulauan Senja.
// Pure logic: no DOM, no canvas, so the headless test can drive it in Node.

export const QUESTS = [
  {
    id: 'shells',
    giver: 'pakjaya',
    title: 'Kerang untuk Pak Jaya',
    brief: 'Kumpulkan 5 kerang di pantai untuk Pak Jaya.',
    target: { type: 'shells', count: 5 },
    reward: 20,
  },
  {
    id: 'letter',
    giver: 'ibusari',
    title: 'Surat untuk Raka',
    brief: 'Antar surat Ibu Sari ke Raka di Mercusuar Cahaya.',
    target: { type: 'deliver', count: 1, npc: 'raka' },
    reward: 30,
  },
  {
    id: 'beacons',
    giver: 'raka',
    title: 'Tiga Obor Mercusuar',
    brief: 'Nyalakan 3 obor di kaki Mercusuar Cahaya.',
    target: { type: 'beacons', count: 3 },
    reward: 30,
  },
  {
    id: 'lanterns',
    giver: 'biksu',
    title: 'Delapan Lentera Senja',
    brief: 'Nyalakan 8 Lentera Senja, lalu kembali ke Kuil Senja.',
    target: { type: 'lanterns', count: 8 },
    reward: 50,
    main: true,
  },
];

export function createQuestState() {
  const state = { accepted: {}, progress: {}, done: {}, coins: 0 };
  for (const q of QUESTS) {
    state.progress[q.id] = 0;
    state.done[q.id] = false;
    state.accepted[q.id] = q.main === true;
  }
  return state;
}

export function questById(id) {
  return QUESTS.find((q) => q.id === id);
}

export function activeQuests(state) {
  return QUESTS.filter((q) => state.accepted[q.id] && !state.done[q.id]);
}

// Feed a world event into the quest state. Returns a list of human-readable
// notices, e.g. ["Kerang 3/5", "Quest selesai: Kerang untuk Pak Jaya (+20)"].
export function applyQuestEvent(state, event) {
  const notices = [];
  for (const q of QUESTS) {
    if (!state.accepted[q.id] || state.done[q.id]) continue;
    const t = q.target;
    let hit = false;
    if (t.type === 'shells' && event.type === 'shell') hit = true;
    if (t.type === 'lanterns' && event.type === 'lantern') hit = true;
    if (t.type === 'beacons' && event.type === 'beacon') hit = true;
    if (t.type === 'deliver' && event.type === 'talk' && event.npc === t.npc) hit = true;
    if (!hit) continue;
    state.progress[q.id] = Math.min(t.count, state.progress[q.id] + 1);
    if (state.progress[q.id] >= t.count) {
      state.done[q.id] = true;
      state.coins += q.reward;
      notices.push(`Quest selesai: ${q.title} (+${q.reward} keping)`);
    } else {
      notices.push(`${q.title}: ${state.progress[q.id]}/${t.count}`);
    }
  }
  return notices;
}

export function acceptQuest(state, questId) {
  const q = questById(questId);
  if (!q || state.accepted[questId]) return false;
  state.accepted[questId] = true;
  return true;
}

export function mainQuestComplete(state) {
  return state.done.lanterns === true;
}
