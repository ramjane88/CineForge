'use client';

import { useEffect, useRef, useState } from 'react';

const LSP = 'cineforge-film-v2';
const LSK = 'cineforge-keys-v2';

export const uid = () => 'x' + Math.random().toString(36).slice(2, 9);

export function freshProject() {
  return { title: '', idea: '', style: 'cinematic, natural light, 35mm lens, shallow depth of field', cast: '', aspect: '16:9', seconds: 5, count: 6, people: [], shots: [] };
}

export function freshSettings() {
  return {
    claude: '',
    groq: '',
    fal: '',
    hf: '',
    engine: 'auto',
    v: 2,
    falT2V: 'fal-ai/wan/v2.2-a14b/text-to-video/turbo',
    falI2V: 'fal-ai/wan/v2.2-a14b/image-to-video/turbo',
    falImg: 'fal-ai/flux/schnell',
    falRes: '480p',
    falRef: 'minimax/h3-max/reference-to-video',
    refRes: '768P',
    refSeconds: 5,
    hfVideo: 'zerogpu-aoti/wan2-2-fp8da-aoti-faster',
    hfImage: 'black-forest-labs/FLUX.1-schnell',
  };
}

export function newShot(x) {
  return { id: uid(), title: (x && x.title) || 'New shot', prompt: (x && x.prompt) || '', motion: (x && x.motion) || 'slow push in', frame: '', clips: [], pick: '', who: null };
}

function read(k) {
  try {
    return JSON.parse(window.localStorage.getItem(k));
  } catch (e) {
    return null;
  }
}

function write(k, v) {
  try {
    window.localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch (e) {
    return false;
  }
}

// The whole film lives in the browser: project, shots, start frames and clip links.
export function useProject() {
  const [project, setProject] = useState(freshProject);
  const [settings, setSettings] = useState(freshSettings);
  const [full, setFull] = useState(false);
  const [autoRun, setAutoRun] = useState(false);
  const ref = useRef({ project: freshProject(), settings: freshSettings() });

  useEffect(() => {
    const p = Object.assign(freshProject(), read(LSP) || {});
    const saved = read(LSK) || {};
    const s = Object.assign(freshSettings(), saved);
    // Settings saved before the Turbo models became the default still hold the old ids.
    if (!saved.v || saved.v < 2) {
      if (saved.falT2V === 'fal-ai/wan/v2.2-a14b/text-to-video') s.falT2V = freshSettings().falT2V;
      if (saved.falI2V === 'fal-ai/wan/v2.2-a14b/image-to-video') s.falI2V = freshSettings().falI2V;
      s.v = 2;
    }
    ref.current = { project: p, settings: s };
    setProject(p);
    setSettings(s);
  }, []);

  function update(fn) {
    const next = JSON.parse(JSON.stringify(ref.current.project));
    fn(next);
    ref.current.project = next;
    setProject(next);
    setFull(!write(LSP, next));
  }

  function updateSettings(fn) {
    const next = { ...ref.current.settings };
    fn(next);
    ref.current.settings = next;
    setSettings(next);
    write(LSK, next);
  }

  // Latest values for long running async work, where the render closure is stale.
  const live = () => ref.current;

  return { project, settings, update, updateSettings, live, full, autoRun, setAutoRun };
}

export function pickedClip(shot) {
  return shot.clips.find((c) => c.id === shot.pick) || shot.clips[shot.clips.length - 1] || null;
}

// Cast members with a photo who appear in a shot. A shot keeps its own pick in shot.who;
// until one is made, anyone whose name is written in the shot description counts.
export function shotPeople(project, shot) {
  const people = (project.people || []).filter((x) => x.photo && x.name.trim());
  if (Array.isArray(shot.who)) return people.filter((x) => shot.who.includes(x.id));
  const text = ' ' + String(shot.prompt || '').toLowerCase() + ' ';
  return people.filter((x) => new RegExp('[^a-z0-9]' + x.name.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^a-z0-9]').test(text));
}

export function newPerson() {
  return { id: uid(), name: '', look: '', photo: '' };
}
