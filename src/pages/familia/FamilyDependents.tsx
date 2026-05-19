import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCalendarDays,
  faCheck,
  faPencil,
  faPlus,
  faTrash,
  faUser,
  faUsers,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { Input } from "@/components/ui/input";

interface Dependent {
  id: number;
  name: string;
  relation: string;
  birthdate: string;
}

const FamilyDependents = () => {
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);
  const [dependents, setDependents] = useState<Dependent[]>([
    { id: 1, name: "Ana Silva", relation: "Filha", birthdate: "2018-03-12" },
    { id: 2, name: "Pedro Silva", relation: "Cônjuge", birthdate: "1990-07-25" },
  ]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", relation: "", birthdate: "" });

  const addNew = () => {
    const id = Date.now();
    setDependents((prev) => [...prev, { id, name: "Novo membro", relation: "", birthdate: "" }]);
    setEditingId(id);
    setForm({ name: "", relation: "", birthdate: "" });
  };

  const startEdit = (dep: Dependent) => {
    setEditingId(dep.id);
    setForm({ name: dep.name, relation: dep.relation, birthdate: dep.birthdate });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ name: "", relation: "", birthdate: "" });
    setDependents((prev) => prev.filter((d) => d.name !== "Novo membro" || d.id !== editingId));
  };

  const saveEdit = (id: number) => {
    if (!form.name.trim()) {
      toast.error("O nome é obrigatório.");
      return;
    }
    setDependents((prev) =>
      prev.map((d) => (d.id === id ? { ...d, name: form.name.trim(), relation: form.relation.trim(), birthdate: form.birthdate } : d)),
    );
    setEditingId(null);
    toast.success("Dependente actualizado.");
  };

  const remove = (id: number) => {
    if (dependents.length <= 1) {
      toast.error("Adicione pelo menos um dependente.");
      return;
    }
    setDependents((prev) => prev.filter((d) => d.id !== id));
    if (editingId === id) setEditingId(null);
    toast.success("Dependente removido.");
  };

  return (
    <MobileLayout role="familia" title="Gerir dependentes">
      <div ref={scopeRef} className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-[var(--color-text-2)]">{dependents.length} membro(s) no agregado</p>
          </div>
          <Button onClick={addNew} size="sm" data-hover-button>
            <span>Adicionar</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
              <FontAwesomeIcon icon={faPlus} className="h-4 w-4" />
            </span>
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dependents.map((dep) => (
            <motion.div
              key={dep.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]"
            >
              {editingId === dep.id ? (
                <div className="space-y-3">
                  <Input
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Nome completo"
                  />
                  <Input
                    value={form.relation}
                    onChange={(e) => setForm((f) => ({ ...f, relation: e.target.value }))}
                    placeholder="Parentesco"
                  />
                  <div className="relative">
                    <FontAwesomeIcon icon={faCalendarDays} className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-3)]" />
                    <Input
                      type="date"
                      value={form.birthdate}
                      onChange={(e) => setForm((f) => ({ ...f, birthdate: e.target.value }))}
                      className="pl-10"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1" onClick={() => saveEdit(dep.id)} data-hover-button>
                      <span>Salvar</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                        <FontAwesomeIcon icon={faCheck} className="h-4 w-4" />
                      </span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={cancelEdit} data-hover-button>
                      <span>Cancelar</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-danger)]/12 text-[var(--color-danger)]" data-button-island>
                        <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
                      </span>
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                      <FontAwesomeIcon icon={faUser} className="h-5 w-5" />
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(dep)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-3)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
                      >
                        <FontAwesomeIcon icon={faPencil} className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(dep.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-3)] transition-colors hover:bg-[rgba(233,123,98,0.1)] hover:text-[hsl(var(--destructive))]"
                      >
                        <FontAwesomeIcon icon={faTrash} className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-base font-semibold text-[var(--color-text)]">{dep.name}</p>
                  {dep.relation && (
                    <p className="text-sm text-[var(--color-text-2)]">{dep.relation}</p>
                  )}
                  {dep.birthdate && (
                    <p className="text-xs text-[var(--color-text-3)]">
                      {new Date(dep.birthdate).toLocaleDateString("pt-PT", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  )}
                </>
              )}
            </motion.div>
          ))}

          <button
            type="button"
            onClick={addNew}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] p-6 text-[var(--color-text-3)] transition-colors duration-200 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
          >
            <FontAwesomeIcon icon={faUsers} className="h-6 w-6" />
            <span className="text-sm font-medium">Adicionar dependente</span>
          </button>
        </div>
      </div>
    </MobileLayout>
  );
};

export default FamilyDependents;
