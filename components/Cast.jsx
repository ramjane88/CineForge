'use client';

import { useState } from 'react';
import { newPerson } from '../lib/project';
import { toFrame } from '../lib/engines';
import { Field } from './ui';

// Cast photos: one clear face photo per character. Shots that name a character are
// generated on fal's reference model, which keeps that face in every clip.
export default function Cast({ p }) {
  const { project, update } = p;
  const people = project.people || [];
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState('');
  const edit = (id, fn) => update((d) => { const x = (d.people || []).find((y) => y.id === id); if (x) fn(x); });

  async function upload(id, file) {
    if (!file) return;
    setErr('');
    try {
      const photo = await toFrame(file, 768);
      edit(id, (x) => { x.photo = photo; });
    } catch (e) {
      setErr(e.message);
    }
  }

  function remove(id) {
    if (confirm !== id) return setConfirm(id);
    update((d) => {
      d.people = (d.people || []).filter((x) => x.id !== id);
      d.shots.forEach((s) => { if (Array.isArray(s.who)) s.who = s.who.filter((w) => w !== id); });
    });
    setConfirm('');
  }

  return (
    <section>
      <h2>Cast photos</h2>
      <p className="lede">Add one clear photo per character to keep the same real face in every shot. Shots that use a cast photo run on the paid reference engine in Keys.</p>
      <div className="card">
        <p className="note">Use photos only of people who agreed, and a parent's okay for children. Photos stay in this browser and go only to fal, with your key, when a clip is made.</p>
        {!people.length && <p className="muted">No cast photos yet.</p>}
        {people.map((x) => (
          <div key={x.id} className="frame">
            <div className="thumb tall">{x.photo ? <img src={x.photo} alt={'Photo of ' + (x.name || 'cast member')} /> : 'No photo'}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              <Field label="Name used in shots" value={x.name} onChange={(v) => edit(x.id, (y) => { y.name = v; })} placeholder="Bunty" />
              <Field label="Look and outfit" value={x.look} onChange={(v) => edit(x.id, (y) => { y.look = v; })} placeholder="a boy of about 10 in a red t-shirt, carrying a notebook" />
              <div className="row">
                <span className="btn ghost file">
                  {x.photo ? 'Change photo' : 'Upload photo'}
                  <input type="file" accept="image/*" aria-label={'Upload a photo for ' + (x.name || 'this cast member')} onChange={(e) => { upload(x.id, e.target.files && e.target.files[0]); e.target.value = ''; }} />
                </span>
                <button type="button" className="btn ghost" onClick={() => remove(x.id)}>{confirm === x.id ? 'Tap again to remove' : 'Remove'}</button>
              </div>
            </div>
          </div>
        ))}
        <div className="row">
          <button type="button" className="btn sec" disabled={people.length >= 12} onClick={() => update((d) => { d.people = [...(d.people || []), newPerson()]; })}>Add cast member</button>
        </div>
        {err && <p className="err">{err}</p>}
      </div>
    </section>
  );
}
