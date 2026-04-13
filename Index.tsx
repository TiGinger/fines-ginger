import { useState, useMemo, useEffect, useRef } from "react";
import SearchBar from "@/components/SearchBar";
import FragranceCard from "@/components/FragranceCard";
import { Fragrance } from "@/data/fragrances";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { LogOut } from "lucide-react";
import { hasMeaningfulStatusFlag } from "@/lib/statusField";

const Index = () => {
  const { signOut, displayName } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [fragrances, setFragrances] = useState<Fragrance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data, error } = await supabase.functions.invoke("sharepoint-data");
        if (error) throw error;
        setFragrances(data.fragrances ?? []);
      } catch (err: any) {
        console.error("Erro ao buscar dados:", err);
        setError(err.message ?? "Erro ao carregar dados do SharePoint");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Reset scroll ao mudar busca
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [searchTerm]);

  const normalize = (text: string) =>
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const filtered = useMemo(() => {
    const sorted = [...fragrances].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
    if (!searchTerm.trim()) return sorted;
    const terms = normalize(searchTerm).split(/\s+/).filter(Boolean);
    return sorted.filter((f) => {
      // Build searchable string from ALL fields of the object
      const allValues = Object.values(f)
        .filter((v) => v != null)
        .map((v) => String(v))
        .join(" ");
      const hasLancamento = hasMeaningfulStatusFlag(f.lancamento);
      const hasEmDesenvolvimento = hasMeaningfulStatusFlag(f.emDesenvolvimento);
      const hasRanking = f.ranking && f.ranking.trim() !== "";

      const searchable = normalize(
        allValues +
        " " +
        (hasLancamento ? "lancamento lançamento" : "") +
        " " +
        (hasEmDesenvolvimento ? "em desenvolvimento desenvolvimento" : "") +
        " " +
        (hasRanking ? "ranking" : ""),
      );
      return terms.every((term) => searchable.includes(term));
    });
  }, [searchTerm, fragrances]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Mobile container */}
      <div className="w-full max-w-md mx-auto flex flex-col min-h-screen">
        {/* Header */}
        <div className="bg-primary px-4 pt-10 pb-4 shadow-lg">
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-primary-foreground text-lg font-bold tracking-wide">🌸 Coleção Fine Fragrance</h1>
            <button
              type="button"
              onClick={signOut}
              className="text-primary-foreground/70 hover:text-primary-foreground transition-colors p-1"
              title="Sair"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
          {displayName && (
            <p className="text-primary-foreground/80 text-sm mb-3">
              Olá, <span className="font-semibold text-primary-foreground">{displayName}</span> 👋
            </p>
          )}
          <SearchBar value={searchTerm} onChange={setSearchTerm} onClear={() => setSearchTerm("")} />
          {searchTerm && !loading && (
            <p className="text-primary-foreground/70 text-xs mt-2 text-center">
              {filtered.length} resultado{filtered.length !== 1 ? "s" : ""} encontrado{filtered.length !== 1 ? "s" : ""}
            </p>
          )}
        </div>

        {/* Results */}
        <div ref={scrollRef} className="flex-1 px-3 py-4 space-y-3 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <span className="text-4xl mb-3 animate-spin">⏳</span>
              <p className="text-sm font-medium">Carregando dados do SharePoint...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-20 text-destructive">
              <span className="text-4xl mb-3">⚠️</span>
              <p className="text-sm font-medium text-center">Erro ao conectar ao SharePoint</p>
              <p className="text-xs mt-1 text-muted-foreground text-center px-4">{error}</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <span className="text-4xl mb-3">🔍</span>
              <p className="text-sm font-medium">Nenhum resultado encontrado</p>
              <p className="text-xs mt-1">Tente outro termo de busca</p>
            </div>
          ) : (
            filtered.map((fragrance, index) => (
              <FragranceCard key={fragrance.codigo || `item-${index}`} fragrance={fragrance} searchTerm={searchTerm} />
            ))
          )}
        </div>

        {/* Footer */}
        {!loading && !error && (
          <div className="px-4 py-3 text-center">
            <p className="text-xs text-muted-foreground">{fragrances.length} itens no catálogo</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
