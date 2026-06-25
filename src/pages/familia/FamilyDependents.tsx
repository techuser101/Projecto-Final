import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faCheck,
  faPencil,
  faPlus,
  faTrash,
  faUser,
  faUsers,
  faXmark,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface Dependent {
  id: string;
  name: string;
  relation: string;
  birthdate: string;
}

const FamilyDependents = () => {
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);
  const { user } = useAuth();

  const [dependents, setDependents] = useState<Dependent[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", relation: "", birthdate: "" });
  const [saving, setSaving] = useState(false);

  const loadDependents = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("dependents")
      .select("id, name, relation, birthdate")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: true });

    if (!error && data) {
      setDependents(data as Dependent[]);
    } else if (error) {
      toast.error("Erro ao carregar dependentes.");
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadDependents();
  }, [loadDependents]);

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ name: "", relation: "", birthdate: "" });
  };

  const addNew = () => {
    setEditingId("__new__");
    setForm({ name: "", relation: "", birthdate: "" });
  };

  const startEdit = (dep: Dependent) => {
    setEditingId(dep.id);
    setForm({ name: dep.name, relation: dep.relation, birthdate: dep.birthdate });
  };

  const saveNew = async () => {
    if (!form.name.trim() || !user) return;
    setSaving(true);
    const { data, error } = await supabase
      .from("dependents")
      .insert({
        owner_id: user.id,
        name: form.name.trim(),
        relation: form.relation.trim() || null,
        birthdate: form.birthdate || "2000-01-01",
      })
      .select("id, name, relation, birthdate")
      .single();

    if (!error && data) {
      setDependents((prev) => [...prev, data as unknown as Dependent]);
      setEditingId(null);
      toast.success("Dependente adicionado.");
    } else {
      toast.error("Erro ao adicionar dependente.");
    }
    setSaving(false);
  };

  const saveEdit = async (id: string) => {
    if (!form.name.trim()) {
      toast.error("O nome é obrigatório.");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("dependents")
      .update({
        name: form.name.trim(),
        relation: form.relation.trim() || null,
        birthdate: form.birthdate || "2000-01-01",
      })
      .eq("id", id);

    if (!error) {
      setDependents((prev) =>
        prev.map((d) =>
          d.id === id
            ? { ...d, name: form.name.trim(), relation: form.relation.trim(), birthdate: form.birthdate }
            : d
        )
      );
      setEditingId(null);
      toast.success("Dependente actualizado.");
    } else {
      toast.error("Erro ao actualizar dependente.");
    }
    setSaving(false);
  };

  const remove = async (id: string) => {
    setSaving(true);
    const { error } = await supabase.from("dependents").delete().eq("id", id);
    if (!error) {
      setDependents((prev) => prev.filter((d) => d.id !== id));
      if (editingId === id) setEditingId(null);
      toast.success("Dependente removido.");
    } else {
      toast.error("Erro ao remover dependente.");
    }
    setSaving(false);
  };

  return (
    <MobileLayout role="familia" title="Gerir dependentes">
      <div ref={scopeRef} className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-[var(--color-text-2)]">
              {loading ? "A carregar..." : `${dependents.length} membro(s) no agregado`}
            </p>
          </div>
          <Button onClick={addNew} size="sm" data-hover-button>
            <span>Adicionar</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
              <FontAwesomeIcon icon={faPlus} className="h-4 w-4" />
            </span>
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)]" />
            ))}
          </div>
        ) : (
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
                      <Button size="sm" className="flex-1" onClick={() => saveEdit(dep.id)} disabled={saving} data-hover-button>
                        {saving ? (
                          <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <span>Salvar</span>
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                              <FontAwesomeIcon icon={faCheck} className="h-4 w-4" />
                            </span>
                          </>
                        )}
                      </Button>
                      <Button variant="outline" size="sm" onClick={cancelEdit} disabled={saving} data-hover-button>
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

            {/* New dependent card (before saving) */}
            {editingId === "__new__" && (
              <motion.div
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]"
              >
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
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={saveNew}
                      disabled={saving || !form.name.trim()}
                      data-hover-button
                    >
                      {saving ? (
                        <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <span>Adicionar</span>
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                            <FontAwesomeIcon icon={faCheck} className="h-4 w-4" />
                          </span>
                        </>
                      )}
                    </Button>
                    <Button variant="outline" size="sm" onClick={cancelEdit} disabled={saving} data-hover-button>
                      <span>Cancelar</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-danger)]/12 text-[var(--color-danger)]" data-button-island>
                        <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
                      </span>
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}

            {editingId !== "__new__" && (
              <button
                type="button"
                onClick={addNew}
                className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] p-6 text-[var(--color-text-3)] transition-colors duration-200 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              >
                <FontAwesomeIcon icon={faUsers} className="h-6 w-6" />
                <span className="text-sm font-medium">Adicionar dependente</span>
              </button>
            )}
          </div>
        )}
      </div>
    </MobileLayout>
  );
};

export default FamilyDependents;
