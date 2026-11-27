import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'

const DIARY = [
  {
    image: '/images/nft-3.jpg',
    title: 'Como nasce um Ape: do esboço à cunhagem',
    excerpt: 'Bastidores do processo criativo por trás dos drops mais comentados.',
    meta: '12 NOV · 6 min',
  },
  {
    image: '/images/nft-5.jpg',
    title: 'Gás, redes e custos: guia da primeira venda',
    excerpt: 'O que realmente importa na hora de fechar a compra.',
    meta: '05 NOV · 8 min',
  },
  {
    image: '/images/nft-7.jpg',
    title: 'Arte generativa e a nova geração',
    excerpt: 'Como algoritmos e curadoria humana moldam o mercado.',
    meta: '29 OUT · 5 min',
  },
] as const

export function MintDiary() {
  return (
    <section aria-labelledby="diario" className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-accent">Editorial</p>
          <h2 id="diario" className="text-2xl font-extrabold tracking-tight">
            Diário da Cunhagem
          </h2>
          <p className="mt-1 max-w-lg text-sm text-muted-foreground">
            Histórias e guias para quem coleciona.
          </p>
        </div>
        <Link
          to="/aprenda"
          className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-widest text-accent hover:underline"
        >
          Ver tudo <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DIARY.map((post) => (
          <article key={post.title} className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="aspect-[16/10] overflow-hidden bg-surface-2">
              <img
                src={post.image}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="grid flex-1 gap-2 p-4">
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{post.meta}</p>
              <h3 className="text-sm font-semibold leading-snug">{post.title}</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">{post.excerpt}</p>
              <Link
                to="/aprenda"
                className="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-semibold text-accent hover:underline"
              >
                Ler mais <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
