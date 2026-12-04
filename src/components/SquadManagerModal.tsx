import React, { useState } from 'react';
import { 
  Users, 
  Plus, 
  Trash2, 
  X, 
  FolderPlus,
  Pencil,
  Check
} from 'lucide-react';
import { useDailyStore } from '../store/useDailyStore';

const PRESET_COLORS = [
  '#6366f1', // Indigo
  '#ec4899', // Pink
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ef4444', // Red
  '#06b6d4', // Cyan
];

export const SquadManagerModal: React.FC = () => {
  const {
    showSquadModal,
    setShowSquadModal,
    squads,
    selectedSquadId,
    selectSquad,
    createSquad,
    updateSquad,
    addParticipant,
    removeParticipant,
  } = useDailyStore();

  const [activeTab, setActiveTab] = useState<'members' | 'new-squad'>('members');
  const [newSquadName, setNewSquadName] = useState('');
  const [newSquadDesc, setNewSquadDesc] = useState('');

  // Renomear squad atual
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');

  // Form for new member
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [isMandatory, setIsMandatory] = useState(true);
  const [avatarColor, setAvatarColor] = useState(PRESET_COLORS[0]);

  if (!showSquadModal) return null;

  const currentSquad = squads.find((s) => s.id === selectedSquadId) || squads[0];

  const handleCreateSquad = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSquadName.trim()) return;
    createSquad(newSquadName.trim(), newSquadDesc.trim());
    setNewSquadName('');
    setNewSquadDesc('');
    setActiveTab('members');
  };

  const startRename = () => {
    setRenameValue(currentSquad.name);
    setIsRenaming(true);
  };

  const handleRename = (e: React.FormEvent) => {
    e.preventDefault();
    const value = renameValue.trim();
    if (value && value !== currentSquad.name) {
      updateSquad(currentSquad.id, { name: value });
    }
    setIsRenaming(false);
  };

  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const initials = name
      .split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    addParticipant(currentSquad.id, {
      name: name.trim(),
      role: role.trim() || 'Team Member',
      isMandatory,
      avatarColor,
      initials: initials || 'TM',
    });

    setName('');
    setRole('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md max-h-[85vh] rounded-2xl bg-zinc-900 border border-zinc-700/80 shadow-2xl flex flex-col overflow-hidden text-zinc-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-850/80">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/40">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-100">
                Gerenciar Squads & Membros
              </h2>
              <span className="text-[11px] text-zinc-400">
                Configure times e participantes da daily
              </span>
            </div>
          </div>

          <button
            onClick={() => setShowSquadModal(false)}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs & Squad Selector */}
        <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-zinc-800 bg-zinc-900">
          {isRenaming ? (
            <form onSubmit={handleRename} className="flex items-center gap-1 min-w-0 flex-1">
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation(); // não deixar Espaço/Enter avançar a daily
                  if (e.key === 'Escape') setIsRenaming(false);
                }}
                autoFocus
                className="min-w-0 flex-1 text-xs bg-zinc-800 text-zinc-100 rounded px-2 py-1 border border-indigo-500 focus:outline-none"
                placeholder="Nome da squad"
              />
              <button
                type="submit"
                className="p-1 rounded text-emerald-400 hover:bg-zinc-800 transition"
                title="Salvar nome"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsRenaming(false)}
                className="p-1 rounded text-zinc-400 hover:bg-zinc-800 transition"
                title="Cancelar"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-1 min-w-0">
              <select
                value={selectedSquadId}
                onChange={(e) => selectSquad(e.target.value)}
                className="min-w-0 max-w-[180px] truncate text-xs bg-zinc-800 text-zinc-200 rounded px-2 py-1 border border-zinc-700 focus:outline-none"
              >
                {squads.map((sq) => (
                  <option key={sq.id} value={sq.id}>
                    {sq.name} ({sq.participants.length} membros)
                  </option>
                ))}
              </select>
              <button
                onClick={startRename}
                className="p-1 rounded text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition"
                title="Renomear squad"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveTab('members')}
              className={`px-2 py-1 text-xs rounded font-medium transition ${
                activeTab === 'members'
                  ? 'bg-indigo-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Membros
            </button>
            <button
              onClick={() => setActiveTab('new-squad')}
              className={`px-2 py-1 text-xs rounded font-medium flex items-center gap-1 transition ${
                activeTab === 'new-squad'
                  ? 'bg-indigo-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <FolderPlus className="w-3 h-3" />
              Nova Squad
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeTab === 'new-squad' ? (
            /* New Squad Form */
            <form onSubmit={handleCreateSquad} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Nome da Nova Squad:
                </label>
                <input
                  type="text"
                  value={newSquadName}
                  onChange={(e) => setNewSquadName(e.target.value)}
                  placeholder="ex: Squad Checkout & Pagamentos"
                  className="w-full text-xs px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Descrição (opcional):
                </label>
                <input
                  type="text"
                  value={newSquadDesc}
                  onChange={(e) => setNewSquadDesc(e.target.value)}
                  placeholder="ex: Daily focada em gateways e billing"
                  className="w-full text-xs px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow transition"
              >
                Criar Squad
              </button>
            </form>
          ) : (
            /* Members Management */
            <div className="space-y-4">
              {/* Add Member Form */}
              <form
                onSubmit={handleAddParticipant}
                className="p-3 rounded-xl bg-zinc-850/60 border border-zinc-800 space-y-2.5"
              >
                <span className="text-xs font-semibold text-zinc-300 block">
                  Adicionar Participante:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nome completo"
                    className="text-xs px-2.5 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    required
                  />
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Papel (ex: Frontend)"
                    className="text-xs px-2.5 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  {/* Color Selector */}
                  <div className="flex items-center gap-1.5">
                    {PRESET_COLORS.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setAvatarColor(c)}
                        className={`w-4 h-4 rounded-full transition-transform ${
                          avatarColor === c ? 'scale-125 ring-2 ring-white' : ''
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>

                  {/* Mandatory Checkbox */}
                  <label className="flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMandatory}
                      onChange={(e) => setIsMandatory(e.target.checked)}
                      className="rounded bg-zinc-800 border-zinc-700 text-indigo-600 focus:ring-0 cursor-pointer"
                    />
                    <span>Obrigatório</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar à Squad
                </button>
              </form>

              {/* Members List */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold tracking-wider uppercase text-zinc-400">
                  Membros atuais ({currentSquad.participants.length})
                </span>
                {currentSquad.participants.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-zinc-800/40 border border-zinc-800 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] text-white"
                        style={{ backgroundColor: p.avatarColor }}
                      >
                        {p.initials}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-semibold text-zinc-200">
                          {p.name}
                        </span>
                        <span className="text-[10px] text-zinc-400">{p.role}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {p.isMandatory && (
                        <span className="px-1.5 py-0.5 text-[9px] font-semibold rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Obrigatorio
                        </span>
                      )}
                      <button
                        onClick={() => removeParticipant(currentSquad.id, p.id)}
                        className="p-1 text-zinc-500 hover:text-rose-400 hover:bg-rose-950/30 rounded transition"
                        title="Remover participante"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-zinc-850/90 border-t border-zinc-800 flex justify-end">
          <button
            onClick={() => setShowSquadModal(false)}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
