import { Link } from 'react-router-dom';
import { ArrowRight, Check, Lock, MessageCircle, Nfc, QrCode, Smartphone, Wifi, X } from 'lucide-react';
import { Seo } from '../components/Seo';
import { absoluteUrl } from '../config/seo';
import { WHATSAPP } from '../store/StoreContext';

const STEPS = [
  { Icon: Smartphone, t: 'Aproxime o celular', s: 'Encoste a parte de trás do celular na tag, no cartão ou na pulseira. A distância é de poucos centímetros.' },
  { Icon: Wifi, t: 'A leitura é instantânea', s: 'O chip responde sem bateria e sem pareamento. Ele é alimentado pelo próprio sinal do celular.' },
  { Icon: Nfc, t: 'O perfil abre sozinho', s: 'O celular abre o endereço guardado no chip. Contato, links, dados do pet ou avaliação do Google, sem baixar app.' },
];

const USES: [string, string][] = [
  ['Cartão de visita digital NFC', 'Para profissionais e empresas: contato, WhatsApp, Instagram, Pix e portfólio com um toque. Atualize depois sem trocar o cartão.'],
  ['Stand NFC e QR Code', 'Um suporte no balcão reúne Instagram, Pix, Wi-Fi, WhatsApp, localização e catálogo em um só ponto de acesso.'],
  ['Placa NFC para avaliações no Google', 'O cliente encosta o celular e cai direto na tela de avaliar o seu negócio.'],
  ['Cardápio digital', 'Restaurantes, bares e cafeterias levam o cliente ao cardápio, ao Wi-Fi e ao Pix sem papel.'],
  ['Barbearias, salões e clínicas', 'Divulgação de serviços, agenda, redes sociais e informações úteis em uma página só.'],
  ['Tags NFC para pets, bagagens, chaves e objetos', 'Quem encontra encosta o celular e vê o contato do dono, sem app.'],
  ['Pulseiras e identificações NFC', 'Para crianças, idosos e pessoas com TEA, com contatos de emergência e orientações acessíveis a quem precisar ajudar.'],
];

const COMPARE = [
  ['Funciona sem bateria', true, true],
  ['Abre sem instalar app', true, true],
  ['Precisa abrir a câmera', false, true],
  ['Leitura em menos de 1 segundo', true, false],
  ['Endereço fixo, conteúdo editável', true, true],
] as const;

const FAQ: [string, string][] = [
  ['O que significa NFC?', 'NFC vem de Near Field Communication, ou “comunicação por campo de proximidade”. É a mesma tecnologia do pagamento por aproximação no cartão e no celular.'],
  ['Meu celular lê NFC?', 'A maioria dos celulares vendidos nos últimos anos lê. No iPhone, a leitura é automática a partir do iPhone XS. No Android, o NFC precisa estar ligado nas configurações. Todo produto AirNext também tem QR Code de reserva.'],
  ['Preciso de aplicativo ou plano?', 'Não é necessário instalar aplicativo para acessar o perfil: o celular abre direto no navegador. O link na bio tem plano Grátis e Pro, e quem compra um produto NFC AirNext ganha o primeiro mês do Pro.'],
  ['O chip tem bateria?', 'Não. Ele é passivo: usa a energia do sinal do celular na hora da leitura, por isso não descarrega e não precisa de carregador.'],
  ['É seguro? Alguém pode copiar meus dados?', 'O chip guarda apenas um endereço (link) para o seu perfil. Seus dados ficam no perfil, e você decide o que mostrar. Como a leitura exige o celular a poucos centímetros, não funciona à distância.'],
  ['Posso mudar as informações depois?', 'Sim. O endereço no chip não muda, mas você edita o perfil quando quiser, e o toque seguinte já mostra a versão nova.'],
  ['Funciona com capinha?', 'Funciona com a maioria das capinhas finas. Capas muito grossas, metálicas ou com cartão atrás podem atrapalhar. Nesse caso, use o QR Code.'],
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'O que é NFC e como essa tecnologia facilita o acesso às suas informações?',
    description: 'Entenda o que é NFC, como funciona no celular e como usar cartões, placas e tags NFC com QR Code.',
    inLanguage: 'pt-BR',
    mainEntityOfPage: absoluteUrl('/o-que-e-nfc/'),
    author: { '@type': 'Organization', name: 'AirNext', url: absoluteUrl('/') },
    publisher: { '@type': 'Organization', name: 'AirNext', url: absoluteUrl('/') },
    dateModified: new Date().toISOString().slice(0, 10),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'AirNext', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: 'O que é NFC', item: absoluteUrl('/o-que-e-nfc/') },
    ],
  },
];

export default function NfcInfoPage() {
  return (
    <>
      <Seo
        title="O que é NFC? Como funciona e para que serve"
        description="Entenda o que é NFC, como funciona no celular e como usar cartões, placas e tags NFC com QR Code para compartilhar contatos, Pix, Wi-Fi, Instagram e avaliações no Google."
        path="/o-que-e-nfc/"
        keywords="o que é NFC, para que serve NFC, como funciona NFC, NFC celular, tag NFC, cartão NFC, cartão de visita digital NFC, stand NFC, placa NFC avaliação Google, QR Code"
        jsonLd={jsonLd}
      />

      {/* Hero */}
      <section className="bg-[#f5f5f7]">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-24">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] bg-[#1d1d1f] text-lime shadow-[0_14px_30px_-12px_rgba(0,0,0,0.5)]"><Nfc size={30} /></span>
          <p className="mt-6 text-[14px] font-semibold uppercase tracking-wider text-ap-link">Guia rápido</p>
          <h1 className="mt-2 text-[34px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[52px]">O que é NFC e como essa tecnologia facilita o acesso às suas informações?</h1>
          <p className="mx-auto mt-5 max-w-2xl text-[19px] leading-relaxed text-[#6e6e73] sm:text-[22px]">NFC é uma tecnologia de comunicação por aproximação que abre informações no celular com um simples toque. Com a AirNext, cartões, placas, stands, pulseiras e tags NFC levam as pessoas a um perfil digital com seus links, contato, WhatsApp, Instagram, Pix, Wi-Fi, cardápio, catálogo ou avaliações no Google. Não precisa instalar aplicativo, e todo produto tem QR Code para celulares sem NFC.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/loja" className="inline-flex h-12 items-center gap-2 rounded-full bg-ap-btn px-7 text-[16px] font-semibold text-ap-btn-fg transition hover:bg-ap-btn-hover active:scale-95">Ver produtos NFC<ArrowRight size={16} /></Link>
            <a href="#como-funciona" className="inline-flex h-12 items-center rounded-full px-7 text-[16px] font-semibold text-ap-link transition hover:underline">Como funciona</a>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Definição */}
        <section className="mx-auto mt-16 max-w-3xl" aria-labelledby="definicao">
          <h2 id="definicao" className="text-[30px] font-bold tracking-tight sm:text-[38px]">Uma tecnologia que você já usa</h2>
          <p className="mt-4 text-[18px] leading-relaxed text-[#424245]">NFC (<em>Near Field Communication</em>) permite que dois aparelhos troquem informações quando ficam a poucos centímetros um do outro. É a mesma tecnologia do pagamento por aproximação, do bilhete de transporte e das chaves digitais.</p>
          <p className="mt-4 text-[18px] leading-relaxed text-[#424245]">Na AirNext, o chip NFC fica dentro de cartões, tags, placas e pulseiras. Ao encostar o celular, ele abre uma página sua, que você edita quando quiser.</p>
        </section>

        {/* Como funciona */}
        <section id="como-funciona" className="mt-16 scroll-mt-24" aria-labelledby="como">
          <h2 id="como" className="text-[30px] font-bold tracking-tight sm:text-[38px]">Como funciona</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ Icon, t, s }, n) => (
              <li key={t} className="rounded-3xl bg-white p-7 ring-1 ring-black/[0.06]">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ap-btn/10"><Icon size={20} className="text-ap-link" /></span>
                <p className="mt-5 text-[12px] font-semibold uppercase tracking-wider text-[#86868b]">Passo {n + 1}</p>
                <p className="text-[20px] font-semibold">{t}</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[#6e6e73]">{s}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Para que serve */}
        <section className="mt-20" aria-labelledby="usos">
          <h2 id="usos" className="text-[30px] font-bold tracking-tight sm:text-[38px]">Para que serve</h2>
          <p className="mt-2 max-w-2xl text-[17px] text-[#6e6e73]">Um mesmo toque, vários usos do dia a dia.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {USES.map(([t, s]) => (
              <li key={t} className="rounded-3xl bg-[#f5f5f7] p-6">
                <p className="text-[18px] font-semibold">{t}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-[#6e6e73]">{s}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* NFC x QR */}
        <section className="mt-20" aria-labelledby="nfc-qr">
          <h2 id="nfc-qr" className="text-[30px] font-bold tracking-tight sm:text-[38px]">NFC ou QR Code?</h2>
          <p className="mt-2 max-w-2xl text-[17px] text-[#6e6e73]">O NFC funciona por aproximação, enquanto o QR Code é lido pela câmera do celular. A AirNext combina as duas opções para facilitar o acesso em diferentes aparelhos e situações.</p>
          <div className="mt-6 overflow-x-auto rounded-3xl bg-white ring-1 ring-black/[0.06]">
            <table className="w-full min-w-[520px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-black/10 text-[13px] uppercase tracking-wider text-[#86868b]">
                  <th className="p-4 font-semibold">&nbsp;</th>
                  <th className="p-4 text-center font-semibold"><Nfc size={16} className="mr-1 inline" />NFC</th>
                  <th className="p-4 text-center font-semibold"><QrCode size={16} className="mr-1 inline" />QR Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {COMPARE.map(([label, nfc, qr]) => (
                  <tr key={label}>
                    <td className="p-4 font-medium">{label}</td>
                    {[nfc, qr].map((v, i) => (
                      <td key={i} className="p-4 text-center">
                        {v ? <Check size={18} className="inline text-[#1d7f3a]" aria-label="Sim" /> : <X size={18} className="inline text-[#86868b]" aria-label="Não" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Segurança */}
        <section className="mt-20 grid items-center gap-8 rounded-[32px] bg-[#1d1d1f] p-8 text-white sm:p-12 md:grid-cols-[auto_1fr]" aria-labelledby="seguranca">
          <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-white/10 text-lime"><Lock size={28} /></span>
          <div>
            <h2 id="seguranca" className="text-[28px] font-bold tracking-tight sm:text-[34px]">Seguro e sob o seu controle</h2>
            <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-white/70">O chip guarda só um link. As informações ficam no seu perfil, e você escolhe o que aparece. A leitura exige o celular colado ao produto, então ninguém lê à distância.</p>
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-20 max-w-3xl" aria-labelledby="faq">
          <h2 id="faq" className="text-[30px] font-bold tracking-tight sm:text-[38px]">Perguntas frequentes</h2>
          <div className="mt-5 divide-y divide-black/10 border-y border-black/10">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-medium [&::-webkit-details-marker]:hidden">
                  {q}<span aria-hidden="true" className="text-[22px] leading-none text-[#1d1d1f] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[16px] leading-relaxed text-[#6e6e73]">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mt-20 rounded-[32px] bg-[#f5f5f7] px-6 py-14 text-center sm:py-20">
          <h2 className="text-[30px] font-bold tracking-tight sm:text-[42px]">Quero conectar meu negócio ao digital</h2>
          <p className="mx-auto mt-3 max-w-xl text-[17px] text-[#6e6e73]">Escolha o produto para o seu caso. Sem app e com 1º mês do Pro grátis.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/loja" className="inline-flex h-12 items-center gap-2 rounded-full bg-ap-btn px-7 text-[16px] font-semibold text-ap-btn-fg transition hover:bg-ap-btn-hover active:scale-95">Ver coleção completa<ArrowRight size={16} /></Link>
            <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Olá! Tenho uma dúvida sobre NFC.')}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-[16px] font-semibold text-[#1d1d1f] ring-1 ring-black/15 transition hover:bg-white/70 active:scale-95"><MessageCircle size={17} />Tirar dúvidas</a>
          </div>
        </section>
      </div>
    </>
  );
}
