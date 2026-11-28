import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Nfc, PawPrint, QrCode, ShieldCheck, Star, Phone, MapPin, Eye } from 'lucide-react';

/**
 * Seção "Entenda cada recurso": blocos alternados com etiqueta, título, descrição,
 * três benefícios, botão e um mockup em CSS ao lado. Textos e visuais originais da AirNext.
 * Paleta: azul oceano, azul claro, branco e cinza.
 */

interface Block {
  id: string;
  tag: string;
  title: [string, string];
  text: string;
  bullets: string[];
  cta: { label: string; to: string };
  note: string;
  visual: ReactNode;
}

function Phone3({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="relative mx-auto w-full max-w-[300px]" role="img" aria-label={label}>
      <div className="rounded-[38px] border border-[#d7e3ee] bg-white p-3 shadow-[0_40px_80px_-30px_rgba(11,95,165,0.45)]">
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-[#e5ebf1]" />
        <div className="rounded-[26px] bg-[#f4f6f8] p-4">{children}</div>
      </div>
    </div>
  );
}

const Chip = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <div className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-[13px] font-semibold text-[#06304F] shadow-sm">
    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EAF5FF] text-[#0B5FA5]">{icon}</span>
    {children}
  </div>
);

const BLOCKS: Block[] = [
  {
    id: 'toque',
    tag: 'NFC E QR CODE · PERFIL',
    title: ['Aproxime o celular.', 'Seu perfil abre na hora.'],
    text: 'Quem recebe o seu cartão, tag ou pulseira só encosta o celular. O perfil abre no navegador, sem instalar nada. Se o aparelho não lê NFC, o QR Code faz o mesmo caminho.',
    bullets: ['Funciona com NFC e com QR Code.', 'Sem aplicativo para quem recebe.', 'Você atualiza o perfil sem trocar o produto.'],
    cta: { label: 'Ver como funciona', to: '/o-que-e-nfc' },
    note: 'Compatível com a maioria dos smartphones atuais.',
    visual: (
      <Phone3 label="Celular exibindo um perfil digital aberto por aproximação NFC">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#0B5FA5]"><Nfc size={14} /> Perfil aberto por NFC</div>
        <div className="mt-3 rounded-2xl bg-white p-4 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#06304F] text-lg font-bold text-white">A</div>
          <p className="mt-2 text-[15px] font-bold text-[#06304F]">Seu nome</p>
          <p className="text-[12px] text-[#6b7683]">Sua profissão ou negócio</p>
        </div>
        <div className="mt-3 space-y-2">
          <Chip icon={<Phone size={14} />}>Chamar no WhatsApp</Chip>
          <Chip icon={<MapPin size={14} />}>Como chegar</Chip>
          <Chip icon={<QrCode size={14} />}>Salvar contato</Chip>
        </div>
      </Phone3>
    ),
  },
  {
    id: 'pet',
    tag: 'PET · COLEIRA E TAG',
    title: ['Se o seu pet se perder,', 'quem achar fala com você.'],
    text: 'Quem encontra o seu pet encosta o celular na coleira e vê o contato do tutor, sem precisar de aplicativo. Você escolhe quais informações aparecem.',
    bullets: ['Contato do tutor a um toque.', 'QR Code como segunda opção de leitura.', 'Você define o que fica visível.'],
    cta: { label: 'Conhecer a linha Pet', to: '/produto/pet' },
    note: 'Pensado para ser rápido em quem está tentando ajudar.',
    visual: (
      <Phone3 label="Celular exibindo a página de um pet encontrado, com contato do tutor">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#0B5FA5]"><PawPrint size={14} /> Pet encontrado</div>
        <div className="mt-3 rounded-2xl bg-white p-4 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#BFE3FF] text-[#06304F]"><PawPrint size={26} /></div>
          <p className="mt-2 text-[15px] font-bold text-[#06304F]">Nome do pet</p>
          <p className="text-[12px] text-[#6b7683]">Fale com o tutor</p>
        </div>
        <div className="mt-3 space-y-2">
          <Chip icon={<Phone size={14} />}>Ligar para o tutor</Chip>
          <Chip icon={<MapPin size={14} />}>Enviar minha localização</Chip>
        </div>
      </Phone3>
    ),
  },
  {
    id: 'google',
    tag: 'AVALIAÇÕES · PLACA GOOGLE',
    title: ['Um toque do cliente.', 'Uma avaliação a mais.'],
    text: 'A placa com NFC leva o cliente direto para a sua página de avaliação no Google. Menos passos, mais gente avaliando enquanto a experiência ainda está fresca.',
    bullets: ['Abre direto na avaliação do Google.', 'QR Code junto, para quem não usa NFC.', 'Ideal para balcão, mesa e recepção.'],
    cta: { label: 'Ver placa de avaliação', to: '/loja/hubgoogle' },
    note: 'Reforce a reputação do seu negócio no dia a dia.',
    visual: (
      <Phone3 label="Celular exibindo a tela de avaliação do Google com cinco estrelas">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#0B5FA5]"><Star size={14} /> Avalie sua experiência</div>
        <div className="mt-3 rounded-2xl bg-white p-4 text-center shadow-sm">
          <p className="text-[15px] font-bold text-[#06304F]">Sua Empresa</p>
          <div className="mt-2 flex justify-center gap-1 text-[#0B5FA5]">
            {[0, 1, 2, 3, 4].map(i => <Star key={i} size={22} fill="currentColor" />)}
          </div>
          <p className="mt-2 text-[12px] text-[#6b7683]">Toque para avaliar no Google</p>
        </div>
        <div className="mt-3 rounded-2xl bg-[#0B5FA5] py-2.5 text-center text-[13px] font-semibold text-white">Escrever avaliação</div>
      </Phone3>
    ),
  },
  {
    id: 'privacidade',
    tag: 'PRIVACIDADE · VOCÊ NO CONTROLE',
    title: ['Mostre só o que', 'você quiser mostrar.'],
    text: 'Cada informação do perfil é sua para exibir ou esconder. Você decide o que aparece para quem toca no seu produto e muda isso quando quiser.',
    bullets: ['Escolha o que fica público.', 'Edite a qualquer momento.', 'Seus dados não ficam presos ao produto físico.'],
    cta: { label: 'Falar com a AirNext', to: '/contato' },
    note: 'Tecnologia a favor de quem usa.',
    visual: (
      <Phone3 label="Celular exibindo opções de visibilidade das informações do perfil">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#0B5FA5]"><ShieldCheck size={14} /> Visibilidade</div>
        <div className="mt-3 space-y-2">
          {['Telefone', 'E-mail', 'Endereço', 'Redes sociais'].map((t, i) => (
            <div key={t} className="flex items-center justify-between rounded-2xl bg-white px-3 py-2.5 shadow-sm">
              <span className="text-[13px] font-semibold text-[#06304F]">{t}</span>
              <span className={`flex h-6 w-11 items-center rounded-full p-0.5 ${i % 3 === 2 ? 'bg-[#cfd6de] justify-start' : 'bg-[#0B5FA5] justify-end'}`}>
                <span className="h-5 w-5 rounded-full bg-white shadow" />
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#6b7683]"><Eye size={12} /> Você controla quem vê o quê.</p>
      </Phone3>
    ),
  },
];

export default function ExplainerSection() {
  const reduce = useReducedMotion();
  return (
    <section id="entenda" aria-labelledby="entenda-title" className="bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#0B5FA5]">Entenda cada recurso</p>
          <h2 id="entenda-title" className="mt-3 text-3xl font-bold tracking-tight text-[#06304F] sm:text-5xl">
            Tecnologia simples de usar, fácil de entender.
          </h2>
          <p className="mt-4 text-[17px] text-[#5b6673]">Veja, em cada caso, como o toque do celular vira informação útil para quem recebe.</p>
        </div>

        <div className="mt-16 space-y-20 sm:space-y-28">
          {BLOCKS.map((b, i) => (
            <motion.article
              key={b.id}
              id={`entenda-${b.id}`}
              initial={reduce ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="grid items-center gap-10 md:grid-cols-2 md:gap-16"
            >
              <div className={i % 2 ? 'md:order-2' : ''}>
                <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#0B5FA5]">{b.tag}</p>
                <h3 className="mt-3 text-3xl font-bold leading-[1.1] tracking-tight text-[#06304F] sm:text-4xl">
                  {b.title[0]}<br /><span className="text-[#0B5FA5]">{b.title[1]}</span>
                </h3>
                <p className="mt-4 text-[17px] leading-relaxed text-[#5b6673]">{b.text}</p>
                <ul className="mt-6 space-y-3">
                  {b.bullets.map(t => (
                    <li key={t} className="flex items-start gap-3 text-[16px] text-[#2B3440]">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EAF5FF] text-[#0B5FA5]"><Check size={13} strokeWidth={3} /></span>
                      {t}
                    </li>
                  ))}
                </ul>
                <Link
                  to={b.cta.to}
                  className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#0B5FA5] px-6 py-3 text-[15px] font-semibold text-white transition hover:bg-[#0E73C9] hover:shadow-lg active:scale-[0.98]"
                >
                  {b.cta.label} <ArrowRight size={16} />
                </Link>
                <p className="mt-3 text-[13px] text-[#8793a0]">{b.note}</p>
              </div>
              <div className={`rounded-[36px] bg-gradient-to-br from-[#EAF5FF] to-[#f4f6f8] p-8 sm:p-12 ${i % 2 ? 'md:order-1' : ''}`}>
                {b.visual}
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
