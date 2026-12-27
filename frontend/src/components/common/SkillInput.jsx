import { useState } from 'react';
import { Plus } from 'lucide-react';
import { SkillTag } from './UI';

export default function SkillInput({ skills = [], onChange, placeholder = 'Add a skill and press Enter (e.g. React, PostgreSQL)' }) {
  const [input, setInput] = useState('');

  const addSkills = (raw) => {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    const existingLower = new Set(skills.map((s) => s.toLowerCase()));
    const next = [...skills];
    for (const part of parts) {
      if (!existingLower.has(part.toLowerCase())) {
        next.push(part);
        existingLower.add(part.toLowerCase());
      }
    }
    onChange(next);
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkills(input);
    }
  };

  const removeSkill = (idx) => {
    onChange(skills.filter((_, i) => i !== idx));
  };

  return (
    <div>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="input-field"
        />
        <button
          type="button"
          onClick={() => addSkills(input)}
          className="btn-secondary shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </div>
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {skills.map((skill, idx) => (
            <SkillTag
              key={`${skill}-${idx}`}
              label={skill}
              variant="preferred"
              onRemove={() => removeSkill(idx)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
