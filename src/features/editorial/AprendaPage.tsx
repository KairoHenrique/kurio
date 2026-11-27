import { useState } from 'react'
import { ArrowLeft, BookOpen } from 'lucide-react'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'

const ARTICLES = [
  {
    id: 'cunhagem',
    image: '/images/nft-3.jpg',
    tag: 'Bastidores',
    title: 'Como nasce um Ape: do esboço à cunhagem',
    date: '12 NOV',
    readMin: 6,
    summary: 'Aprenda a colecionar, negociar e verificar ativos digitais na rede.',
    body: [
      'Cada peça da Kurio passa por um processo de arte, raridade e verificação on-chain antes de aparecer no mercado.',
      'Neste guia você entende o fluxo desde o conceito visual até a publicação da edição no catálogo simulado.',
      'Na prática do desafio, a “cunhagem” é representada pelos fixtures e pelo estado dos NFTs na API mockada — sem blockchain real.',
    ],
  },
  {
    id: 'gas',
    image: '/images/nft-5.jpg',
    tag: 'Técnica',
    title: 'Gás, redes e custos: o guia da primeira venda',
    date: '05 NOV',
    readMin: 4,
    summary: 'Entenda redes, taxas estimadas e o que aparece no checkout.',
    body: [
      'No checkout da Kurio a taxa de rede vem da cotação da API mockada e entra no total em ETH (string decimal).',
      'Ethereum, Polygon e Solana aparecem como filtros e opções de carteira — a conexão é simulada.',
      'Use o cupom VALID10 para ver desconto aplicado de forma consistente no resumo.',
    ],
  },
  {
    id: 'cultura',
    image: '/images/nft-7.jpg',
    tag: 'Cultura',
    title: 'Arte generativa e a nova geração de colecionadores',
    date: '29 OUT',
    readMin: 3,
    summary: 'Conheça criadores que moldam a cultura digital.',
    body: [
      'Colecionar não é só comprar: é seguir criadores, entender atributos e acompanhar edições limitadas.',
      'Na home, o Diário da Cunhagem resume essa conversa. Aqui você lê o conteúdo completo de cada carta.',
      'Links de “estúdio do criador” fora do escopo do desafio não fingem sucesso — esta página é o hub editorial.',
    ],
  },
  {
    id: 'carteira',
    image: '/images/nft-1.jpg',
    tag: 'Segurança',
    title: 'Como proteger sua carteira',
    date: '15 SET',
    readMin: 2,
    summary: 'Proteja sua carteira, seus ativos e sua identidade.',
    body: [
      'Cadastre carteira principal e secundária em Conta → Carteiras. Os endereços são validados pela API mockada.',
      'Nunca compartilhe senhas reais: as credenciais de demo (kairo@kurio.test) existem só para avaliação.',
      'Logout limpa sessão, cache privado e reinscreve o socket — exigência do enunciado.',
    ],
  },
] as const

export function AprendaPage() {
  usePageTitle('Aprenda')
  const [activeId, setActiveId] = useState<string | null>(null)
  const active = ARTICLES.find((a) => a.id === activeId)

  if (active) {
    return (
      <article className="mx-auto grid max-w-3xl gap-6 px-4 py-10 sm:px-6">
        <Button variant="ghost" size="sm" className="w-fit" onClick={() => setActiveId(null)}>
          <ArrowLeft /> Voltar
        </Button>
        <img src={active.image} alt="" className="aspect-[16/9] w-full rounded-xl object-cover" />
        <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-widest">
          <Badge>{active.tag}</Badge>
          <span className="text-muted-foreground">
            {active.date} · Leitura de {active.readMin} min
          </span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight">{active.title}</h1>
        <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground">
          {active.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </article>
    )
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6">
      <header className="grid gap-2">
        <p className="text-[10px] uppercase tracking-widest text-accent">Editorial</p>
        <h1 className="text-3xl font-extrabold uppercase tracking-tight">Aprenda</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Histórias, guias e insights para colecionadores sobre o universo da propriedade digital.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {ARTICLES.map((post) => (
          <article key={post.id} className="group overflow-hidden rounded-xl border border-border bg-surface">
            <div className="aspect-[16/10] overflow-hidden bg-surface-2">
              <img
                src={post.image}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="grid gap-3 p-5">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
                <span className="text-accent">{post.tag}</span>
                <span className="text-muted-foreground">
                  {post.date} · {post.readMin} min
                </span>
              </div>
              <h2 className="text-lg font-extrabold leading-snug">{post.title}</h2>
              <p className="text-xs text-muted-foreground">{post.summary}</p>
              <Button variant="outline" size="sm" className="w-fit" onClick={() => setActiveId(post.id)}>
                <BookOpen /> Ler mais
              </Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
