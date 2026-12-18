// @ts-nocheck
/**
 * Nova landing page da AirNext (substitui a antiga na rota "/").
 *
 * - O CSS vive em ./home/home.css e está TODO restrito à classe ".anx" (não vaza para o resto do site).
 * - As imagens ficam em /public/landing.
 * - Login e cadastro usam as rotas reais do site: /login, /register (e /dashboard se já estiver logado).
 * - A landing antiga (pages/LandingPage.tsx) continua no projeto SÓ porque a loja ainda importa PRODUCTS/FORMATS dela.
 */
import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { usePublicFeedbacks } from '../hooks/usePublicFeedbacks';
import { GOOGLE_REVIEW_URL } from '../components/feedback';
import { CATALOG_PRODUCTS, formatBRL } from '../config/catalog';
import { AIRNEXT_FAQ, AIRNEXT_DEFINITION } from '../config/aiContent';
import { LEGAL_CONFIG } from '../config/legal';
import { OPEN_COOKIE_SETTINGS_EVENT } from '../lib/cookieConsent';
import { LOGO_ON_LIGHT, LOGO_ON_DARK } from '../components/BrandLogo';
import './home/home.css';

const CookieConsent = lazy(() => import('../components/legal/CookieConsent').then(m => ({ default: m.CookieConsent })));

/* Contatos da AirNext (rodapé e plano de produtos NFC). */
const WHATS = LEGAL_CONFIG.whatsappNumber || '5547996287761';
const INSTA_URL = LEGAL_CONFIG.instagramUrl || 'https://www.instagram.com/airnext.com.br/';
const EMAIL = 'contato@airnext.com.br';

/* Botão de cadastro: leva para /register (ou para o painel, se a pessoa já estiver logada). */
function CtaLink({ children, ...rest }) {
  const { user } = useAuth();
  return <Link to={user ? '/dashboard' : '/register'} {...rest}>{children}</Link>;
}

/* Marca: ícone (palmeira) da AirNext + nome. */
function Brand({ dark = false, to = '' }) {
  const img = <img src={dark ? LOGO_ON_DARK : LOGO_ON_LIGHT} alt="" width={373} height={520} decoding="async" draggable={false} />;
  const txt = <span>AirNext</span>;
  return to
    ? <Link className="logo" to={to} aria-label="AirNext — página inicial">{img}{txt}</Link>
    : <a className="logo" href="#topo" aria-label="AirNext — topo da página">{img}{txt}</a>;
}

/* ---------- ícones ---------- */
const P = {
  wa: 'M12 3a9 9 0 00-7.8 13.5L3 21l4.6-1.2A9 9 0 1012 3zm4.3 11.6c-.2.6-1.2 1.1-1.7 1.2-.4.1-1 .1-1.6-.1a9 9 0 01-3.8-2.8c-1-1.3-1.5-2.4-1.5-3.4 0-.8.4-1.2.6-1.4.2-.2.4-.2.5-.2h.4c.1 0 .3 0 .4.4l.6 1.5c0 .1.1.3 0 .4l-.3.5-.3.3c-.1.1-.2.3-.1.5.3.5.8 1.1 1.4 1.5.6.5 1.1.7 1.3.8.2.1.4 0 .5-.1l.6-.8c.1-.2.3-.2.5-.1l1.4.7c.2.1.3.2.3.3 0 .2 0 .6-.2 1z',
  ig: 'M7 3h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7a4 4 0 014-4zm5 5a4 4 0 100 8 4 4 0 000-8zm5.5-1.5a1 1 0 100 2 1 1 0 000-2z',
  pin: 'M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.500a2.500 2.500 0 010 5z',
  star: 'M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.600 5.700 21.100l1.500-7L2 9.300l7-.8z',
  phone: 'M6.600 3h3l1.500 4-2 1.500a11 11 0 006.400 6.400l1.500-2 4 1.500v3a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z',
  heart: 'M12 21s-8-5.300-8-11a4.500 4.500 0 018-2.800A4.500 4.500 0 0120 10c0 5.700-8 11-8 11z',
  shield: 'M12 2l8 3v6c0 5-3.400 9-8 11-4.600-2-8-6-8-11V5z',
  link: 'M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1',
  chart: 'M4 20V10m6 10V4m6 16v-7m5 7H3',
  palette: 'M12 3a9 9 0 100 18c1.500 0 2-1 1.500-2s0-2 1.500-2h2a4 4 0 004-4c0-5-4-10-9-10zM7.500 12a1 1 0 100-2 1 1 0 000 2zm3-4a1 1 0 100-2 1 1 0 000 2zm4.500 0a1 1 0 100-2 1 1 0 000 2z',
  type: 'M4 7V4h16v3M9 20h6M12 4v16',
  grid: 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  paw: 'M8 4a2 2 0 100 4 2 2 0 000-4zm8 0a2 2 0 100 4 2 2 0 000-4zM4 10a2 2 0 100 4 2 2 0 000-4zm16 0a2 2 0 100 4 2 2 0 000-4zM12 11c-3 0-5.500 3.500-5.500 6 0 1.800 1.500 2.500 3 2.500 1 0 1.800-.5 2.500-.5s1.500.5 2.500.5c1.500 0 3-.700 3-2.500 0-2.500-2.500-6-5.500-6z',
};
const Ico = ({ n, fill = true, ...p }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d={P[n]} /></svg>
);

/* ---------- celular com perfil ---------- */
function Phone({ p }) {
  return (
    <div className="phone" role="img" aria-label={`Exemplo de perfil: ${p.name}, ${p.sub}`}>
      <span className="notch" />
      <div className="screen" style={{ background: p.bg, color: p.fg || '#fff', fontFamily: p.font }}>
        <div className="avatar" style={{ color: p.fg || '#fff' }}>{p.name[0]}</div>
        <h4>{p.name}</h4>
        <div className="sub">{p.sub}</div>
        {p.btns.map((b, i) => (
          <div key={p.name + i} className={'pbtn' + (b.alt ? ' alt' : '')} style={b.style}>
            <Ico n={b.i} /> {b.t}
          </div>
        ))}
        <div className="pfoot">exemplo ilustrativo</div>
      </div>
    </div>
  );
}

const PROFILES = [
  {
    id: 'personal', tab: 'Pessoal',
    name: 'Marina Costa', sub: 'Designer de produto',
    bg: 'linear-gradient(160deg,#7a3cff,#ff5a8a)',
    btns: [{ i: 'wa', t: 'Chamar no WhatsApp' }, { i: 'ig', t: 'Instagram' }, { i: 'link', t: 'Meu portfólio' }, { i: 'phone', t: 'Salvar contato', alt: true }],
    title: 'Seu cartão de visita que nunca acaba',
    text: 'Uma aproximação e a pessoa já tem seu WhatsApp, redes, portfólio e contato salvo. Mudou de telefone ou de emprego? Edite uma vez e tudo se atualiza.',
    pts: ['Botão “Salvar contato” direto na agenda', 'Redes, links e portfólio em uma página só', 'Sem reimprimir cartão quando algo muda'],
  },
  {
    id: 'business', tab: 'Negócio',
    name: 'Café Aurora', sub: 'Cafeteria · Aberto agora',
    bg: 'linear-gradient(160deg,#ff8a1f,#b3260e)',
    btns: [{ i: 'doc', t: 'Ver cardápio' }, { i: 'pin', t: 'Como chegar' }, { i: 'star', t: 'Avaliar no Google' }, { i: 'wa', t: 'Pedir no WhatsApp', alt: true }],
    title: 'Mais avaliações, mais pedidos, na mesa e no balcão',
    text: 'Deixe a placa no balcão: o cliente escaneia, vê cardápio, horários e localização, e avalia você no Google em segundos. É a vitrine que trabalha o dia todo.',
    pts: ['Botão direto para avaliação no Google', 'Galeria, destaques e horários de funcionamento', 'Contatos e pedidos pelo WhatsApp'],
  },
  {
    id: 'pet', tab: 'Pet',
    name: 'Thor', sub: 'Golden Retriever · 4 anos',
    bg: 'linear-gradient(160deg,#0fb5a0,#0a5f8a)',
    btns: [{ i: 'phone', t: 'Ligar para o tutor' }, { i: 'pin', t: 'Onde ele mora' }, { i: 'shield', t: 'Vacinas e saúde' }, { i: 'wa', t: 'Achei o Thor!', alt: true }],
    title: 'Se ele se perder, quem achar sabe quem ligar',
    text: 'Uma plaquinha na coleira abre o perfil do seu pet com seus contatos, saúde e um botão para avisar que ele foi encontrado.',
    pts: ['Contato do tutor a um toque', 'Ficha de saúde e vacinas', 'Perfil fora dos buscadores, mais discreto'],
  },
  {
    id: 'kids', tab: 'Kids',
    name: 'Lia', sub: 'Pulseira de segurança',
    bg: 'linear-gradient(160deg,#ff5a8a,#ffb02e)',
    btns: [{ i: 'phone', t: 'Falar com a mamãe' }, { i: 'heart', t: 'Alergias e saúde' }, { i: 'pin', t: 'Escola' }, { i: 'wa', t: 'Contato do papai', alt: true }],
    title: 'Tranquilidade nos passeios, na escola e no parque',
    text: 'Em uma pulseira ou etiqueta, as informações essenciais da criança ficam a um toque de quem precisar ajudar. Sem foto pública, por privacidade.',
    pts: ['Contatos dos responsáveis e alergias', 'Foto não aparece no link público', 'Não indexa em buscadores como o Google'],
  },
  {
    id: 'senior', tab: 'Sênior',
    name: 'Seu Antônio', sub: '78 anos · Dados de emergência',
    bg: 'linear-gradient(160deg,#17a35a,#0b4d3f)',
    btns: [{ i: 'phone', t: 'Ligar para a filha' }, { i: 'heart', t: 'Medicamentos' }, { i: 'shield', t: 'Plano de saúde' }, { i: 'pin', t: 'Endereço', alt: true }],
    title: 'Cuidado que acompanha quem você ama',
    text: 'Medicamentos, alergias, plano de saúde e contato de emergência acessíveis em segundos para qualquer pessoa que precise socorrer.',
    pts: ['Informações de emergência sempre à mão', 'Família edita pelo celular, quando quiser', 'Privacidade: sem foto e sem indexação'],
  },
  {
    id: 'tea', tab: 'TEA',
    name: 'Davi', sub: 'Apoio e comunicação · TEA',
    bg: 'linear-gradient(160deg,#2a56ff,#14d6a4)',
    btns: [{ i: 'heart', t: 'Como me ajudar' }, { i: 'shield', t: 'Gatilhos e cuidados' }, { i: 'phone', t: 'Falar com a família' }, { i: 'doc', t: 'Rotina', alt: true }],
    title: 'Mais acolhimento, menos explicações em momentos difíceis',
    text: 'Um perfil que orienta quem está por perto: como ajudar, o que evitar e quem chamar. Ele ganha respeito, a família ganha segurança.',
    pts: ['Orientações claras para estranhos', 'Contato da família a um toque', 'Dados sensíveis fora dos buscadores'],
  },
];


/* ---------- menu (fundo branco, borda preta) ---------- */
const NAV = [['como', 'Como funciona'], ['perfis', 'Perfis'], ['reais', 'Exemplos'], ['produtos', 'Produtos'], ['planos', 'Planos'], ['faq', 'Dúvidas']];
const MENU_EXTRA = [['/loja', 'Loja'], ['/o-que-e-nfc', 'O que é NFC'], ['/blog', 'Blog'], ['/suporte', 'Suporte']];
function Nav() {
  const { user } = useAuth();
  const [hide, setHide] = useState(false);
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  const [act, setAct] = useState('');
  const menuRef = useRef(false);
  menuRef.current = menu;
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setSolid(y > 40);
      if (Math.abs(y - last) > 6) { setHide(y > 220 && y > last && !menuRef.current); last = y; }
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const els = NAV.map(([id]) => document.getElementById(id)).filter(Boolean);
    const vis = new Set();
    const io = new IntersectionObserver(es => {
      es.forEach(e => e.isIntersecting ? vis.add(e.target.id) : vis.delete(e.target.id));
      const first = NAV.map(([id]) => id).find(id => vis.has(id));
      setAct(first || '');
    }, { rootMargin: '-35% 0px -60% 0px', threshold: 0 });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!menu) return;
    const k = e => { if (e.key === 'Escape') setMenu(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [menu]);
  return (
    <div className="fnav-wrap" data-hide={hide} data-solid={solid}>
      <nav className="fnav nav" aria-label="Principal" onFocus={() => setHide(false)}>
        <Brand />
        <div className="nav-links">
          {NAV.map(([id, t]) => <a key={id} href={'#' + id} className={act === id ? 'act' : ''} aria-current={act === id ? 'true' : undefined}>{t}</a>)}
        </div>
        <div className="nav-cta">
          {user ? (
            <Link className="btn btn-lime" to="/dashboard">Meu painel</Link>
          ) : (
            <>
              <Link className="btn btn-login" to="/login">Login</Link>
              <Link className="btn btn-lime" to="/register">Cadastre grátis</Link>
            </>
          )}
        </div>
        <button className="burger" aria-expanded={menu} aria-controls="fmenu" aria-label={menu ? 'Fechar menu' : 'Abrir menu'} onClick={() => setMenu(m => !m)}><span /></button>
      </nav>
      <div className="fmenu" id="fmenu" hidden={!menu} onClick={() => setMenu(false)}>
        {user ? (
          <Link className="fm-cta" to="/dashboard">Meu painel</Link>
        ) : (
          <>
            <Link className="fm-login" to="/login">Login</Link>
            <Link className="fm-cta" to="/register">Cadastre grátis</Link>
          </>
        )}
        {NAV.map(([id, t]) => <a key={id} href={'#' + id}>{t}</a>)}
        {MENU_EXTRA.map(([to, t]) => <Link key={to} to={to}>{t}</Link>)}
      </div>
    </div>
  );
}

function Hero() {
  return (
    <header className="band hero" id="topo">
      <div className="wrap" style={{ paddingBottom: 0, paddingTop: 0 }}>
        <div className="hero-grid">
          <div>
            <span className="eyebrow" style={{ background: 'rgba(255,255,255,.18)' }}>Seu perfil pronto em minutos</span>
            <h1>Uma página no seu estilo. <em>Tudo em um link</em> pra compartilhar.</h1>
            <p className="lead">Crie seu perfil na AirNext do seu jeito e compartilhe tudo em um único link: loja, negócio, pet, kids e muito mais. Edite quando quiser.</p>
            <div className="trio" aria-label="Três jeitos de abrir o mesmo perfil"><span>Link</span><i>+</i><span>QR Code</span><i>+</i><span>NFC</span></div>
            <div className="row" style={{ marginTop: 30 }}>
              <CtaLink className="btn btn-lime" >Começar grátis</CtaLink>
              <a className="btn btn-line" href="#planos">Ou Pro por R$ 17,90/mês</a>
            </div>
            <p className="pricehint">Comece grátis ou assine o Pro por <b>R$ 17,90 por mês</b>. <a href="#planos">Confira os planos →</a></p>
            <div className="hero-proof"><span>Sem app, sem reimprimir</span><span>Edite quando quiser</span><span>Loja, negócio, pet e kids</span></div>
          </div>
          <div className="stage">
            <div className="fan" aria-label="Exemplos de perfis AirNext no celular">
              <span className="shot s1"><img src="/landing/perfil-marzinho.jpg" alt="Perfil de sorveteria com avaliação no Google, redes e Wi-Fi" width="889" height="1280" fetchpriority="high" /></span>
              <span className="shot s3"><img src="/landing/perfil-erick.jpg" alt="Perfil de atleta com vídeo do YouTube e links" width="889" height="1280" fetchpriority="high" /></span>
              <span className="shot s2"><img src="/landing/perfil-barbearia.jpg" alt="Perfil de barbearia com avaliação, agenda, Wi-Fi e Pix" width="519" height="1280" fetchpriority="high" /></span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function Marquee() {
  const items = ['Cartão de visita', 'Cardápio na mesa', 'Avaliação no Google', 'Coleira de pet', 'Pulseira kids', 'Link na bio', 'Cuidado sênior', 'Apoio TEA', 'Eventos e feiras'];
  const row = items.concat(items);
  return (
    <div className="marquee" aria-hidden="true"><div>{row.map((t, i) => <span key={i}>{t}</span>)}</div></div>
  );
}

function Quick() {
  const cards = [
    { k: 'O que é', t: 'Seu link, sua cara.', d: 'Uma página só sua que junta redes, loja, contatos e tudo o que você faz. Um endereço. Zero bagunça.', ic: 'link', c: '#2a56ff', tags: ['Redes', 'Loja', 'Contatos'] },
    { k: 'O que faz', t: 'Abre num toque.', d: 'Por link, QR Code ou NFC. Quem recebe não instala nada. Você edita quando quiser e vê quem passou por lá.', ic: 'bolt', c: '#7a3cff', tags: ['Link', 'QR Code', 'NFC'] },
    { k: 'O que vende', t: 'Começa grátis.', d: 'Perfil grátis, Pro por R$ 17,90/mês e cartões, placas e pulseiras NFC para levar o seu link no bolso.', ic: 'star', c: '#10c988', tags: ['Grátis', 'Pro', 'Produtos NFC'] },
  ];
  return (
    <section className="band quick" aria-labelledby="h-quick">
      <div className="wrap">
        <span className="eyebrow">Entenda rápido</span>
        <h2 id="h-quick">AirNext em 5 segundos.</h2>
        <div className="qgrid">
          {cards.map((c, i) => (
            <article key={c.k} className="qcard" style={{ '--c': c.c }}>
              <div className="qtop"><span className="qk">{c.k}</span><span className="qic"><Ico n={c.ic} fill={false} /></span></div>
              <span className="qn" aria-hidden="true">0{i + 1}</span>
              <h3>{c.t}</h3>
              <p>{c.d}</p>
              <div className="qtags">{c.tags.map(t => <span key={t}>{t}</span>)}</div>
            </article>
          ))}
        </div>
        <div className="row" style={{ marginTop: 34 }}>
          <CtaLink className="btn btn-ink" >Começar grátis</CtaLink>
          <a className="btn btn-line" href="#planos">Confira os planos Pro</a>
        </div>
      </div>
    </section>
  );
}

function Problem() {
  return (
    <section className="band problem" aria-labelledby="h-problem">
      <div className="wrap split">
        <div>
          <span className="eyebrow">O problema</span>
          <h2 id="h-problem">Cartão de papel vai para a gaveta. O seu vai para o bolso.</h2>
          <p className="lead">Todo mundo guarda número no celular e esquece de onde veio. Com a AirNext, a pessoa toca uma vez e o seu contato, seus links e sua oferta ficam na tela, atualizados.</p>
          <div className="row" style={{ marginTop: 28 }}><CtaLink className="btn btn-ink" >Quero o meu</CtaLink></div>
        </div>
        <div className="vs">
          <div className="box old"><h3>Do jeito antigo</h3><ul><li>Imprimir de novo a cada mudança</li><li>Telefone errado no cartão</li><li>Sem saber quem viu</li></ul></div>
          <div className="box new"><h3>Do jeito AirNext</h3><ul style={{ listStyle: 'disc' }}><li>Edita no celular e atualiza na hora</li><li>Um toque abre tudo: contato, redes, avaliação</li><li>Estatísticas de visitas, toques e cliques</li></ul></div>
        </div>
      </div>
    </section>
  );
}

/* ---------- como funciona ---------- */
const STEPS = [
  { k: 'Crie', t: 'Crie seu perfil em minutos', d: 'Escolha o tipo (pessoal, negócio, loja, pet, kids...) e preencha o essencial. O seu endereço próprio nasce na hora.', img: '/landing/perfil-marzinho.jpg', c: '#bff500', alt: 'Perfil de sorveteria recém-criado' },
  { k: 'Personalize', t: 'Deixe do seu jeito', d: 'Cores, fontes, fotos, links e layout. Você mexe e vê o celular mudar ao vivo, antes de salvar.', img: '/landing/perfil-stefani.jpg', c: '#ff7ab0', alt: 'Perfil de salão de beleza em tons de rosa' },
  { k: 'Compartilhe', t: 'Um perfil, três jeitos de abrir', d: 'Mande o link, mostre o QR Code ou encoste o NFC. Quem recebe abre direto no navegador, sem instalar nada.', img: '/landing/perfil-erick.jpg', c: '#7ad7ff', alt: 'Perfil de atleta com vídeo e links' },
  { k: 'Edite', t: 'Mudou algo? Edite quando quiser', d: 'Atualize pelo celular e o link continua o mesmo. Nada de reimprimir cartão, placa ou pulseira.', img: '/landing/perfil-barbearia.jpg', c: '#10c988', alt: 'Perfil de barbearia com agenda, Wi-Fi e Pix' },
  { k: 'Acompanhe', t: 'Veja quem olhou e o que clicou', d: 'Visitas, toques, leituras de QR Code e cliques nos links. Descubra o que funciona e invista nisso.', img: '/landing/perfil-marzinho.jpg', c: '#9bb4ff', alt: 'Perfil de sorveteria com estatísticas' },
];
function Stickers({ i }) {
  if (i === 0) return <><div className="stk r" style={{ background: '#bff500' }}>✓ Perfil criado</div><div className="stk l">seu-endereco</div></>;
  if (i === 1) return <><div className="stk r swat">{['#7a3cff', '#ff5a8a', '#10c988', '#ffc82e', '#2a56ff'].map(c => <i key={c} style={{ background: c }} />)}</div><div className="stk l">Cores · Fontes · Layout</div></>;
  if (i === 2) return <><div className="stk r col"><b>Link</b><b>QR Code</b><b>NFC</b></div><div className="stk l" style={{ background: '#7ad7ff' }}>Sem instalar nada</div></>;
  if (i === 3) return <><div className="stk r" style={{ background: '#10c988' }}>Atualizado agora ✓</div><div className="stk l">Mesmo link</div></>;
  return <><div className="stk r bars" aria-hidden="true">{[40, 62, 48, 80, 100].map((h, k) => <u key={k} style={{ height: h + '%', animationDelay: k * 60 + 'ms' }} />)}</div><div className="stk l">Visitas · exemplo</div></>;
}
function How() {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(false);
  const ref = useRef<any>(null);
  const n = STEPS.length;
  useEffect(() => {
    if (!ref.current || !('IntersectionObserver' in window)) { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  const run = seen && !hold && !paused;
  const st = STEPS[i];
  return (
    <section className="band how" id="como" aria-labelledby="h-how" ref={ref}>
      <div className="wrap">
        <span className="eyebrow" style={{ background: 'rgba(255,255,255,.14)' }}>Como funciona</span>
        <h2 id="h-how">Seu link no ar em 5 passos.</h2>
        <p className="lead" style={{ color: '#b9c1dd' }}>Se você sabe usar o Instagram, sabe usar a AirNext.</p>
        <div className="hwrap" style={{ '--c': st.c }} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
          <div className="hlist" role="tablist" aria-label="Passos" aria-orientation="vertical"
            onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); setI((i + 1) % n); } if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); setI((i - 1 + n) % n); } }}>
            {STEPS.map((x, k) => (
              <button key={x.k} role="tab" aria-selected={k === i} tabIndex={k === i ? 0 : -1} className="hrow" data-on={k === i} style={{ '--c': x.c }} onClick={() => setI(k)}>
                <span className="hn">{k + 1}</span>
                <span className="hb">
                  <b>{x.k}</b>
                  <span className="hd"><span><strong>{x.t}</strong><span className="hp">{x.d}</span></span></span>
                </span>
                <span className="hline" data-run={k === i && run} onAnimationEnd={() => k === i && setI((k + 1) % n)} />
              </button>
            ))}
            <button className="pp" onClick={() => setPaused(p => !p)} aria-pressed={paused} style={{ justifySelf: 'start' }}>{paused ? '▶ Retomar' : '❚❚ Pausar'}</button>
          </div>
          <div className="hstage2">
            <div className="hphone">
              <span className="shot">
                {STEPS.map((x, k) => <img key={k} className={'hi' + (k === i ? ' on' : '')} src={x.img} alt={k === i ? x.alt : ''} aria-hidden={k !== i} width="889" height="1280" loading="lazy" />)}
              </span>
              <Stickers key={i} i={i} />
            </div>
          </div>
        </div>
        <div className="row" style={{ marginTop: 38 }}><CtaLink className="btn btn-lime" >Criar meu perfil grátis</CtaLink></div>
      </div>
    </section>
  );
}

/* ---------- setores: carrossel de cards com detalhes ---------- */
const phoneOf = id => PROFILES.find(x => x.id === id);
const SECTORS = [
  { id: 'personal', tab: 'Pessoal', tag: 'Cartão de visita digital', c: '#7a3cff', fg: '#fff', img: '/landing/link-na-bio.jpg', kind: 'art', w: 960, h: 1280, alt: 'Link na bio profissional com links, projetos e selo verificado',
    title: 'Seu cartão de visita que nunca acaba', text: 'Reúna WhatsApp, redes, portfólio e contato em uma página só. Mudou de telefone ou de emprego? Edite uma vez e tudo se atualiza.',
    pts: ['Botão “Salvar contato” direto na agenda', 'Instagram, site, vídeos e projetos em um link', 'Selo de verificado e página com a sua cara'] },
  { id: 'business', tab: 'Negócio', tag: 'Google, Wi-Fi, Pix e agenda', c: '#10c988', fg: '#0b1020', img: '/landing/perfil-barbearia.jpg', kind: 'shot', w: 519, h: 1280, alt: 'Perfil de barbearia com avaliação no Google, agenda, Wi-Fi e Pix',
    title: 'Seu balcão, vitrine e recepção em um toque', text: 'O cliente aproxima o celular ou lê o QR Code e resolve tudo: avalia no Google, vê horários, copia a senha do Wi-Fi, paga no Pix e agenda.',
    pts: ['Avaliação no Google a um toque', 'Horário de funcionamento e agenda online', 'Wi-Fi com senha e QR Code, e Pix'] },
  { id: 'shop', tab: 'Loja', tag: 'Produtos e promoções', c: '#bff500', fg: '#0b1020', img: '/landing/perfil-gabriel-loja.jpg', kind: 'art', w: 1024, h: 1280, alt: 'Perfil com abas Links e Loja mostrando produtos e uma promoção',
    title: 'Uma loja dentro do seu link', text: 'Mostre produtos, preços e promoções com validade em uma aba de Loja, ao lado dos seus links. Quem entra já vê o que você vende.',
    pts: ['Aba Links e aba Loja no mesmo perfil', 'Produtos com preço e foto', 'Promoções com prazo e botão de ação'] },
  { id: 'pet', tab: 'Pet', tag: 'Plaquinha na coleira', c: '#0fb5a0', fg: '#fff',
    title: 'Se ele se perder, quem achar sabe quem ligar', text: 'Uma plaquinha na coleira abre o perfil do seu pet com seus contatos, saúde e um botão para avisar que ele foi encontrado.',
    pts: ['Contato do tutor a um toque', 'Ficha de saúde e vacinas', 'Perfil fora dos buscadores, mais discreto'] },
  { id: 'kids', tab: 'Kids', tag: 'Pulseira de segurança', c: '#ff5a8a', fg: '#fff',
    title: 'Tranquilidade nos passeios, na escola e no parque', text: 'Em uma pulseira ou etiqueta, as informações essenciais da criança ficam a um toque de quem precisar ajudar. Sem foto pública, por privacidade.',
    pts: ['Contatos dos responsáveis e alergias', 'Foto não aparece no link público', 'Não indexa em buscadores como o Google'] },
  { id: 'senior', tab: 'Sênior', tag: 'Dados de emergência', c: '#17a35a', fg: '#fff',
    title: 'Cuidado que acompanha quem você ama', text: 'Medicamentos, alergias, plano de saúde e contato de emergência acessíveis em segundos para qualquer pessoa que precise socorrer.',
    pts: ['Informações de emergência sempre à mão', 'A família edita pelo celular, quando quiser', 'Privacidade: sem foto e sem indexação'] },
  { id: 'tea', tab: 'TEA', tag: 'Apoio e comunicação', c: '#2a56ff', fg: '#fff',
    title: 'Mais acolhimento, menos explicações em momentos difíceis', text: 'Um perfil que orienta quem está por perto: como ajudar, o que evitar e quem chamar. Ele ganha respeito, a família ganha segurança.',
    pts: ['Orientações claras para estranhos', 'Contato da família a um toque', 'Dados sensíveis fora dos buscadores'] },
];
function SectorMedia({ sc, big }) {
  if (sc.img && sc.kind === 'shot') return <span className="shot" style={big ? { width: 'min(290px,100%)' } : null}><img src={sc.img} alt={sc.alt} width={sc.w} height={sc.h} loading="lazy" /></span>;
  if (sc.img) return <img className="artimg" src={sc.img} alt={sc.alt} width={sc.w} height={sc.h} loading="lazy" />;
  return <Phone p={phoneOf(sc.id)} />;
}
function SectorModal({ idx, onClose, onMove }) {
  const sc = SECTORS[idx];
  const closeRef = useRef<any>(null);
  const back = useRef<any>(document.activeElement);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (closeRef.current) closeRef.current.focus();
    const k = e => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') onMove(1); if (e.key === 'ArrowLeft') onMove(-1); };
    window.addEventListener('keydown', k);
    const b = back.current;
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', k); if (b && b.focus) b.focus(); };
  }, []);
  return (
    <div className="sm" role="dialog" aria-modal="true" aria-label={'Perfil ' + sc.tab} onClick={onClose}>
      <div className="sm-card" key={sc.id} style={{ '--c': sc.c }} onClick={e => e.stopPropagation()}>
        <div className="sm-media"><SectorMedia sc={sc} big /></div>
        <div className="sm-body">
          <span className="sm-tag" style={{ background: sc.c, color: sc.fg }}>{sc.tab} · {sc.tag}</span>
          <h3>{sc.title}</h3>
          <p>{sc.text}</p>
          <ul className="checks">{sc.pts.map(t => <li key={t}>{t}</li>)}</ul>
          {!sc.img && <p className="note">Tela de exemplo ilustrativa. O seu perfil usa os seus dados.</p>}
          <div className="row" style={{ marginTop: 22 }}>
            <CtaLink className="btn btn-ink">Criar perfil {sc.tab}</CtaLink>
            <a className="btn btn-line" href="#planos" onClick={onClose}>Conhecer o Pro</a>
          </div>
        </div>
        <button className="sm-x" ref={closeRef} aria-label="Fechar" onClick={onClose}>×</button>
        <div className="sm-nav">
          <button aria-label="Setor anterior" onClick={() => onMove(-1)}>←</button>
          <span>{idx + 1} de {SECTORS.length}</span>
          <button aria-label="Próximo setor" onClick={() => onMove(1)}>→</button>
        </div>
      </div>
    </div>
  );
}
function Profiles() {
  const [open, setOpen] = useState(-1);
  const rail = useRef<any>(null);
  useEffect(() => {
    const h = e => { const k = SECTORS.findIndex(x => x.id === e.detail); if (k >= 0) setOpen(k); };
    window.addEventListener('airnext:profile', h);
    return () => window.removeEventListener('airnext:profile', h);
  }, []);
  const scroll = d => rail.current && rail.current.scrollBy({ left: d * 300, behavior: 'smooth' });
  return (
    <section className="band profiles" id="perfis" aria-labelledby="h-prof">
      <div className="wrap">
        <span className="eyebrow">Um link para cada jeito de viver</span>
        <h2 id="h-prof">Pessoa, negócio, loja, pet ou família. Tem perfil para você.</h2>
        <p className="lead">Cada setor tem layout, cores e informações pensados para o seu caso. Toque em um card para ver tudo.</p>
        <div className="rail-top">
          <span className="hint">Arraste para o lado ou use as setas</span>
          <div className="railbtns">
            <button className="rbtn" aria-label="Voltar" onClick={() => scroll(-1)}>←</button>
            <button className="rbtn" aria-label="Avançar" onClick={() => scroll(1)}>→</button>
          </div>
        </div>
        <div className="rail sec" ref={rail} role="list" aria-label="Setores">
          {SECTORS.map((sc, i) => (
            <button key={sc.id} role="listitem" className="scard" style={{ '--c': sc.c, '--f': sc.fg }} onClick={() => setOpen(i)} aria-label={'Ver detalhes: ' + sc.tab}>
              <span className="spv"><SectorMedia sc={sc} /></span>
              <span className="sinfo"><b>{sc.tab}</b><small>{sc.tag}</small><em>Ver detalhes →</em></span>
            </button>
          ))}
        </div>
      </div>
      {open >= 0 && <SectorModal idx={open} onClose={() => setOpen(-1)} onMove={d => setOpen(v => (v + d + SECTORS.length) % SECTORS.length)} />}
    </section>
  );
}

function Stats() {
  const [on, setOn] = useState(false);
  useEffect(() => { const id = setTimeout(() => setOn(true), 150); return () => clearTimeout(id); }, []);
  const vals = [34, 52, 41, 68, 59, 86, 100];
  const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  return (
    <section className="band stats" id="resultados" aria-labelledby="h-stats">
      <div className="wrap split">
        <div>
          <span className="eyebrow">Resultados que você vê</span>
          <h2 id="h-stats">Saiba quem olhou, de onde veio e o que clicou.</h2>
          <p className="lead">Veja visitas, toques no NFC, leituras do QR Code e compartilhamentos. Descubra o que funciona e invista nisso.</p>
          <div className="chips"><span className="chip">Visitas</span><span className="chip">Toques NFC</span><span className="chip">QR Code</span><span className="chip">Cliques nos links</span></div>
          <div className="row" style={{ marginTop: 30 }}><CtaLink className="btn btn-ink" >Acompanhar meus números</CtaLink></div>
        </div>
        <figure className="chart" style={{ margin: 0 }} aria-label="Gráfico de exemplo de visitas na semana">
          <header><strong>Visitas na semana</strong><span>Dados de exemplo</span></header>
          <div className="bars">{vals.map((v, i) => <div key={i} className="bar" style={{ height: on ? v + '%' : '4%' }} title={days[i] + ': ' + v} />)}</div>
          <div className="days">{days.map(d => <span key={d}>{d}</span>)}</div>
          <div className="kpis">
            <div className="kpi"><b>Visitas</b><small>quantas pessoas abriram</small></div>
            <div className="kpi"><b>Cliques</b><small>no WhatsApp, site e redes</small></div>
          </div>
        </figure>
      </div>
    </section>
  );
}


function Plans() {
  const rail = useRef<any>(null);
  const [idx, setIdx] = useState(0);
  const N = 3;
  const card = () => rail.current ? rail.current.querySelector('.plan') : null;
  const to = i => { const c = card(); if (c && rail.current) rail.current.scrollTo({ left: i * (c.offsetWidth + 22), behavior: 'smooth' }); };
  const onScroll = () => { const c = card(), r = rail.current; if (!c || !r) return; const end = r.scrollLeft >= r.scrollWidth - r.clientWidth - 4 && r.scrollLeft > 0; setIdx(end ? N - 1 : Math.min(N - 1, Math.max(0, Math.round(r.scrollLeft / (c.offsetWidth + 22))))); };
  const wa = 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent('Oi! Quero saber sobre os cartões, placas e pulseiras NFC da AirNext.');
  return (
    <section className="band plans" id="planos" aria-labelledby="h-plans">
      <div className="wrap">
        <span className="eyebrow" style={{ background: 'var(--ink)', color: '#fff' }}>Planos</span>
        <h2 id="h-plans">Comece grátis ou vá de Pro por R$ 17,90/mês.</h2>
        <p className="lead" style={{ color: 'var(--ink)' }}>Seu perfil funciona de graça. Quando precisar de mais, o Pro libera tudo por um preço que cabe no bolso.</p>
        <div className="rail-top">
          <span className="hint" style={{ color: 'var(--ink)' }}>Arraste para o lado ou use as setas</span>
          <div className="railbtns">
            <button className="rbtn" aria-label="Plano anterior" onClick={() => to(Math.max(0, idx - 1))}>←</button>
            <button className="rbtn" aria-label="Próximo plano" onClick={() => to(Math.min(N - 1, idx + 1))}>→</button>
          </div>
        </div>
        <div className="prail" ref={rail} onScroll={onScroll} role="list" aria-label="Planos">
          <article className="plan free" role="listitem">
            <h3>Grátis</h3>
            <div className="price">R$ 0<small>para sempre</small></div>
            <p>Para testar e começar a divulgar.</p>
            <ul><li>Link na bio com seu endereço</li><li>Apps e links personalizáveis</li><li>Temas, cores, fontes e layouts</li><li>Prévia ao vivo no Studio</li></ul>
            <CtaLink className="btn btn-ink" style={{ marginTop: 'auto' }}>Criar grátis</CtaLink>
          </article>
          <article className="plan pro" role="listitem">
            <span className="badge">AirNext Pro</span>
            <h3>Pro</h3>
            <div className="price">R$ 17,90<small>por mês</small></div>
            <p>Para quem leva o perfil a sério.</p>
            <ul><li>Links ilimitados</li><li>Redes rápidas no topo da página</li><li>Sem a marca AirNext no rodapé</li><li>Tudo do plano grátis</li></ul>
            <CtaLink className="btn btn-lime" style={{ marginTop: 'auto' }}>Quero o Pro</CtaLink>
          </article>
          <article className="plan nfc" role="listitem">
            <span className="badge" style={{ background: '#fff' }}>Produtos NFC</span>
            <h3>Cartões, placas e pulseiras</h3>
            <div className="price" style={{ fontSize: '2rem' }}>A partir de {formatBRL(Math.min(...CATALOG_PRODUCTS.filter(p => p.price > 0).map(p => p.price)))}<small>veja modelos e valores na loja</small></div>
            <p>Para abrir o seu perfil com um toque.</p>
            <ul><li>NFC e QR Code no mesmo produto</li><li>Para negócio, pessoa, pet, kids e mais</li><li>O endereço não muda: edite quando quiser</li></ul>
            <div className="plan-btns">
              <Link className="btn btn-lime" to="/loja">Ver a loja</Link>
              <a className="btn btn-line" href={wa} target="_blank" rel="noopener noreferrer">Pedir pelo WhatsApp</a>
            </div>
          </article>
        </div>
        <div className="pdots" role="tablist" aria-label="Escolher plano">
          {['Grátis', 'Pro', 'Produtos NFC'].map((t, i) => <button key={t} role="tab" aria-selected={i === idx} aria-label={'Ver ' + t} onClick={() => to(i)} />)}
        </div>
      </div>
    </section>
  );
}

/* ---------- produtos NFC (loja) ---------- */
const RAIL_IMGS: Record<string, string> = import.meta.glob('../assets/rail/*-front.webp', { eager: true, query: '?url', import: 'default' }) as any;
const EXTRA_IMGS: Record<string, string> = import.meta.glob('../assets/airnext/evento-expositor.webp', { eager: true, query: '?url', import: 'default' }) as any;
const railImg = (id: string) => {
  const k = Object.keys(RAIL_IMGS).find(p => p.endsWith('/' + id + '-front.webp'));
  if (k) return RAIL_IMGS[k];
  if (id === 'hubgoogle') return '/img/google-branca-parede.webp';
  if (id === 'evento') { const e = Object.keys(EXTRA_IMGS)[0]; return e ? EXTRA_IMGS[e] : ''; }
  return '';
};
const PROD_COLORS: Record<string, string> = { pro: '#dfe8ff', stand: '#c9b5ff', pet: '#bff500', kids: '#ffc2d9', senior: '#b8efcf', tea: '#9fd0ff', combo: '#ffe08a', hubgoogle: '#c9f4e4', service: '#dfe8ff', tag: '#e6e6ff', corporate: '#d5dcf5', evento: '#ffd9b3' };
function Produtos() {
  return (
    <section className="band prods" id="produtos" aria-labelledby="h-prods">
      <div className="wrap">
        <span className="eyebrow" style={{ background: 'var(--ink)', color: '#fff' }}>Produtos NFC</span>
        <h2 id="h-prods">Leve o seu link para o mundo físico.</h2>
        <p className="lead" style={{ color: 'var(--muted)' }}>Cartões, tags, coleiras, pulseiras, stands e placas com NFC e QR Code. Aproximou o celular, abriu o seu perfil. Você edita o conteúdo quando quiser, sem trocar o produto.</p>
        <div className="pgrid">
          {CATALOG_PRODUCTS.map(p => {
            const img = railImg(p.id);
            return (
              <Link key={p.id} to={'/loja/' + p.id} className="pcard" aria-label={`${p.name} — ${formatBRL(p.price)}`}>
                <span className="pimg" style={{ background: PROD_COLORS[p.id] || '#eef1ff' }}>
                  {img ? <img src={img} alt={p.name} loading="lazy" width="320" height="320" /> : <Ico n={p.id === 'senior' ? 'heart' : 'bolt'} style={{ width: 64, height: 64, opacity: .55 }} />}
                </span>
                <span className="ptag">{p.tag}</span>
                <b>{p.name}</b>
                <small>{p.desc}</small>
                <span className="pfoot2"><strong>{p.price > 0 ? 'R$ ' + p.price.toFixed(2).replace('.', ',') : 'Sob consulta'}</strong><em>Ver produto →</em></span>
              </Link>
            );
          })}
        </div>
        <div className="row" style={{ marginTop: 40 }}>
          <Link className="btn btn-ink" to="/loja">Ver toda a loja</Link>
          <Link className="btn btn-line" to="/o-que-e-nfc">O que é NFC?</Link>
          <a className="btn btn-line" href={`https://wa.me/${WHATS}?text=${encodeURIComponent('Oi! Quero saber sobre os produtos NFC da AirNext.')}`} target="_blank" rel="noopener noreferrer">Falar no WhatsApp</a>
        </div>
      </div>
    </section>
  );
}

/* ---------- depoimentos (os mesmos cadastrados no Admin; some se não houver nenhum) ---------- */
function Depoimentos() {
  const { feedbacks } = usePublicFeedbacks();
  if (!feedbacks.length) return null;
  const avg = feedbacks.reduce((a, f) => a + (f.rating || 0), 0) / feedbacks.length;
  return (
    <section className="band depo" id="depoimentos" aria-labelledby="h-depo">
      <div className="wrap">
        <span className="eyebrow">Quem usa, recomenda</span>
        <h2 id="h-depo">O que dizem sobre a AirNext.</h2>
        <p className="lead" style={{ color: 'var(--muted)' }}>Nota média {avg.toFixed(1).replace('.', ',')} de 5 em {feedbacks.length} {feedbacks.length === 1 ? 'avaliação' : 'avaliações'}.</p>
        <div className="dgrid">
          {feedbacks.slice(0, 6).map((f, i) => (
            <figure key={f.id || i} className="dcard">
              <div className="dstars" aria-label={`${f.rating} de 5 estrelas`}>{'★'.repeat(Math.round(f.rating || 0))}<span>{'★'.repeat(5 - Math.round(f.rating || 0))}</span></div>
              <blockquote>{f.comment}</blockquote>
              <figcaption>
                {f.photo_url ? <img src={f.photo_url} alt="" width="40" height="40" loading="lazy" /> : <i aria-hidden="true">{(f.name || 'AN').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()}</i>}
                <span><b>{f.name || 'Cliente AirNext'}</b>{f.role && <small>{f.role}</small>}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="row" style={{ marginTop: 34 }}>
          <a className="btn btn-ink" href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer">Avaliar a AirNext no Google</a>
        </div>
      </div>
    </section>
  );
}

/* ---------- quem somos, ajuda e contato ---------- */
const HELP = [
  ['/o-que-e-nfc', 'O que é NFC', 'Como a aproximação do celular abre o seu perfil, sem app e sem bateria.'],
  ['/suporte', 'Suporte e tutoriais', 'Passo a passo para ativar o produto, editar o perfil e tirar dúvidas.'],
  ['/blog', 'Blog', 'Dicas de networking, avaliações no Google, pets e segurança.'],
  ['/sobre', 'Sobre a AirNext', 'Quem somos, o que fazemos e como cuidamos dos seus dados.'],
  ['/politica-de-trocas-e-entregas', 'Trocas e entregas', 'Prazos, envio para todo o Brasil e política de troca.'],
  ['/contato', 'Fale com a gente', 'E-mail, WhatsApp e formulário de contato.'],
];
function QuemSomos() {
  return (
    <section className="band about" id="quem-somos" aria-labelledby="h-about">
      <div className="wrap">
        <div className="about-top">
          <div>
            <span className="eyebrow" style={{ background: 'rgba(255,255,255,.16)' }}>Quem somos</span>
            <h2 id="h-about">Tecnologia brasileira, feita em Balneário Camboriú.</h2>
            <p className="lead" style={{ color: '#d3dcff' }}>{AIRNEXT_DEFINITION}</p>
            <p className="lead" style={{ color: '#d3dcff', marginTop: 14 }}>Atendemos Balneário Camboriú, Itajaí, Camboriú e toda a região, com envio para todo o Brasil.</p>
            <div className="row" style={{ marginTop: 28 }}>
              <a className="btn btn-lime" href={`https://wa.me/${WHATS}`} target="_blank" rel="noopener noreferrer">Chamar no WhatsApp</a>
              <a className="btn btn-line" href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </div>
          </div>
          <ul className="eco" aria-label="Compromissos da AirNext">
            <li><b>100%</b><span>reciclável</span></li>
            <li><b>0 papel</b><span>sem reimpressão de cartões</span></li>
            <li><b>100%</b><span>embalagens biodegradáveis</span></li>
          </ul>
        </div>
        <div className="hgrid" id="ajuda">
          {HELP.map(([to, t, d]) => (
            <Link key={to} to={to} className="hcard"><b>{t}</b><small>{d}</small><em>Abrir →</em></Link>
          ))}
        </div>
      </div>
    </section>
  );
}


const FAQ_BASE = [
  ['Preciso instalar algum aplicativo?', 'Não. A pessoa encosta o celular e o perfil abre no navegador. Se o aparelho não tiver NFC, ela escaneia o QR Code com a câmera.'],
  ['Posso mudar meus dados depois?', 'Sim, quando quiser. O endereço do perfil continua o mesmo, então não precisa trocar o cartão, a placa ou a pulseira.'],
  ['Funciona em iPhone e Android?', 'Sim. A maioria dos celulares atuais lê NFC, e o QR Code funciona em qualquer câmera.'],
  ['E a privacidade de crianças, idosos e pessoas com TEA?', 'Nesses perfis a foto não aparece no link público e a página fica fora dos buscadores. Você escolhe quais informações mostrar.'],
  ['Preciso pagar para começar?', 'Não. O perfil é grátis. O plano Pro é opcional e custa R$ 17,90 por mês: links ilimitados, redes no topo e página sem a marca AirNext.'],
];
const FAQ_ALL = (() => {
  const seen = new Set(FAQ_BASE.map(([q]) => q.toLowerCase()));
  const extra = AIRNEXT_FAQ.filter(f => !seen.has(f.question.toLowerCase()) && !/aplicativo/i.test(f.question)).map(f => [f.question, f.answer]);
  return FAQ_BASE.concat(extra);
})();
function Faq() {
  const [open, setOpen] = useState(0);
  const [all, setAll] = useState(false);
  const list = all ? FAQ_ALL : FAQ_ALL.slice(0, 6);
  return (
    <section className="band faq" id="faq" aria-labelledby="h-faq">
      <div className="wrap">
        <span className="eyebrow" style={{ background: 'rgba(255,255,255,.14)' }}>Dúvidas</span>
        <h2 id="h-faq" style={{ marginBottom: 36 }}>Ficou com alguma dúvida?</h2>
        {list.map(([q, a], i) => (
          <div className="qa" key={q} data-open={open === i}>
            <button aria-expanded={open === i} aria-controls={'a' + i} id={'q' + i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<i aria-hidden="true">+</i></button>
            <div className="a" id={'a' + i} role="region" aria-labelledby={'q' + i}><div><p>{a}</p></div></div>
          </div>
        ))}
        <div className="row" style={{ marginTop: 28 }}>
          {FAQ_ALL.length > 6 && <button className="btn btn-line" style={{ color: '#fff' }} onClick={() => setAll(v => !v)}>{all ? 'Ver menos perguntas' : `Ver todas as ${FAQ_ALL.length} perguntas`}</button>}
          <Link className="btn btn-line" style={{ color: '#fff' }} to="/suporte">Suporte e tutoriais</Link>
        </div>
      </div>
    </section>
  );
}

function Final() {
  return (
    <section className="band final" id="comecar" aria-labelledby="h-final">
      <div className="wrap">
        <div>
          <h2 id="h-final">Sua próxima conexão está a um toque.</h2>
          <p className="lead">Crie seu perfil em minutos e comece a ser encontrado do jeito mais simples que existe.</p>
          <div className="row" style={{ marginTop: 34 }}>
            <CtaLink className="btn btn-lime" >Criar meu perfil grátis</CtaLink>
            <a className="btn btn-line" href="#perfis">Ver os perfis</a>
          </div>
        </div>
        <figure className="final-pic"><img src="/landing/perfis-empilhados.jpg" alt="Três perfis AirNext empilhados: barbearia, oficina e sorveteria" width="720" height="1280" loading="lazy" /></figure>
      </div>
    </section>
  );
}

/* ---------- lightbox (qualquer imagem com zoom) ---------- */
const zoom = (items, index) => window.dispatchEvent(new CustomEvent('airnext:zoom', { detail: { items, index } }));
function Lightbox() {
  const [st, setSt] = useState(null);
  const closeRef = useRef<any>(null);
  const back = useRef<any>(null);
  useEffect(() => {
    const h = e => { back.current = document.activeElement; setSt(e.detail); };
    window.addEventListener('airnext:zoom', h);
    return () => window.removeEventListener('airnext:zoom', h);
  }, []);
  const n = st ? st.items.length : 0;
  const go = d => setSt(v => v && ({ ...v, index: (v.index + d + v.items.length) % v.items.length }));
  const close = () => { setSt(null); if (back.current && back.current.focus) back.current.focus(); };
  useEffect(() => {
    if (!st) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (closeRef.current) closeRef.current.focus();
    const k = e => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', k); };
  }, [!!st]);
  if (!st) return null;
  const it = st.items[st.index];
  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label="Imagem ampliada" onClick={close}>
      <figure onClick={e => e.stopPropagation()}>
        <img src={it.src} alt={it.alt} />
        {it.cap && <figcaption>{it.cap}</figcaption>}
      </figure>
      <button className="x" ref={closeRef} aria-label="Fechar" onClick={close}>×</button>
      {n > 1 && <>
        <button className="pv" aria-label="Anterior" onClick={e => { e.stopPropagation(); go(-1); }}>‹</button>
        <button className="nx" aria-label="Próxima" onClick={e => { e.stopPropagation(); go(1); }}>›</button>
        <div className="count" aria-live="polite">{st.index + 1} de {n}</div>
      </>}
    </div>
  );
}

/* ---------- perfis reais ---------- */
const REAIS = [
  { src: '/landing/perfil-marzinho.jpg', t: 'Marzinho Sorvetes', s: 'Sorveteria · Google, redes e Wi-Fi', w: 889, h: 1280, alt: 'Perfil da sorveteria Marzinho com avaliação no Google, redes e contato e Wi-Fi' },
  { src: '/landing/perfil-erick.jpg', t: 'Erick', s: 'Atleta · vídeo e links', w: 889, h: 1280, alt: 'Perfil do atleta Erick com foto de pódio, Instagram e vídeo do YouTube' },
  { src: '/landing/perfil-stefani.jpg', t: 'Stefani Barbosa Nail', s: 'Salão de beleza · agenda e redes', w: 889, h: 1280, alt: 'Perfil de salão de beleza com botão de agendamento, horários e redes' },
  { src: '/landing/perfil-barbearia.jpg', t: 'Barbearia', s: 'Avaliação, agenda, Wi-Fi e Pix', w: 519, h: 1280, alt: 'Perfil de barbearia com avaliação no Google, agenda, Wi-Fi e Pix' },
];
function Reais() {
  const rail = useRef<any>(null);
  const items = REAIS.map(r => ({ src: r.src, alt: r.alt, cap: r.t + ' · ' + r.s }));
  const scroll = d => rail.current && rail.current.scrollBy({ left: d * 290, behavior: 'smooth' });
  const banner = [{ src: '/landing/tres-celulares.webp', alt: 'Três perfis AirNext lado a lado: um de cinema, um de empreendedor com loja e um de atleta', cap: 'Perfis de áreas bem diferentes, cada um com a sua cara' }];
  return (
    <section className="band reais" id="reais" aria-labelledby="h-reais">
      <div className="wrap">
        <div className="reais-head">
          <div>
            <span className="eyebrow">Perfis feitos com a AirNext</span>
            <h2 id="h-reais">Cada perfil com a cara de quem criou.</h2>
            <p className="lead">Sorveteria, atleta, salão, barbearia. Cores, fotos, vídeos, Wi-Fi, Pix e agenda no mesmo lugar. Toque em um exemplo para ampliar.</p>
          </div>
          <button className="banner" onClick={() => zoom(banner, 0)} aria-label="Ampliar imagem com três perfis">
            <img src="/landing/tres-celulares.webp" alt="Três perfis AirNext lado a lado" width="1280" height="720" loading="lazy" />
          </button>
        </div>
        <div className="rail-top">
          <span className="hint">Arraste para o lado ou use as setas</span>
          <div className="railbtns">
            <button className="rbtn" aria-label="Voltar" onClick={() => scroll(-1)}>←</button>
            <button className="rbtn" aria-label="Avançar" onClick={() => scroll(1)}>→</button>
          </div>
        </div>
        <div className="rail" ref={rail} role="list" aria-label="Exemplos de perfis">
          {REAIS.map((r, i) => (
            <button key={r.t} role="listitem" className="rcard" onClick={() => zoom(items, i)} aria-label={'Ampliar perfil: ' + r.t}>
              <span className="shot"><img src={r.src} alt={r.alt} width={r.w} height={r.h} loading="lazy" /></span>
              <b>{r.t}</b><small>{r.s}</small>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- negócios ---------- */
const NEG = [
  { src: '/landing/flach-wifi.jpg', t: 'Avaliação e Wi-Fi num toque', s: 'O cliente avalia no Google, liga, chama no Instagram e copia a senha do Wi-Fi.', alt: 'Perfil de oficina em tema escuro com avaliação no Google, redes e Wi-Fi' },
  { src: '/landing/sorveteria.jpg', t: 'Tudo da loja num só lugar', s: 'Avaliação no Google, redes e contato, e Wi-Fi com QR Code, na cor da sua marca.', alt: 'Perfil de sorveteria em roxo com avaliação, redes e Wi-Fi' },
  { src: '/landing/perfil-gabriel-loja.jpg', t: 'Loja e promoções no perfil', s: 'Aba de loja com produtos, preços e ofertas com validade.', alt: 'Perfil com abas Links e Loja mostrando produtos e uma promoção' },
  { src: '/landing/link-na-bio.jpg', t: 'Link na bio profissional', s: 'Links, vídeos e seus projetos organizados, com selo de verificado.', alt: 'Link na bio profissional com links, projetos e selo verificado em um celular' },
];
function Negocios() {
  const items = NEG.map(n => ({ src: n.src, alt: n.alt, cap: n.t + ' · ' + n.s }));
  const chips = [['Avaliação no Google', '#10c988'], ['Redes e contato', '#bff500'], ['Wi-Fi com QR Code', '#14d6a4'], ['Pix', '#dfe8ff'], ['Loja e promoções', '#c9b5ff'], ['Agenda online', '#9fd0ff']];
  return (
    <section className="band neg" id="negocios" aria-labelledby="h-neg">
      <div className="wrap">
        <span className="eyebrow" style={{ background: 'var(--ink)', color: '#fff' }}>Para negócios</span>
        <h2 id="h-neg">Seu balcão, sua vitrine e sua recepção em um toque.</h2>
        <p className="lead" style={{ color: 'var(--muted)' }}>O cliente aproxima o celular da placa e resolve tudo sem baixar nada. Você ganha avaliações, contatos e agendamentos.</p>
        <div className="nchips">{chips.map(([t, c]) => <span key={t} className="nchip" style={{ background: c }}>{t}</span>)}</div>
        <div className="ngrid">
          {NEG.map((n, i) => (
            <button key={n.t} className="ncard" onClick={() => zoom(items, i)} aria-label={'Ampliar: ' + n.t}>
              <img src={n.src} alt={n.alt} width="1024" height="1280" loading="lazy" />
              <b>{n.t}</b><small>{n.s}</small>
            </button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 40 }}><CtaLink className="btn btn-ink" >Criar o perfil do meu negócio</CtaLink></div>
      </div>
    </section>
  );
}

/* ---------- agenda e Bento ---------- */
const AGENDA = [
  {
    id: 'cliente', tab: 'Cliente agenda', src: '/landing/agendamento-passos.jpg', w: 1024, h: 1280,
    alt: 'Quatro telas: agendar pelo perfil, escolher o serviço, horário confirmado com código e consulta pelo código',
    title: 'O cliente agenda sozinho, sem você parar o que está fazendo',
    text: 'Pelo seu perfil, a pessoa escolhe o serviço, o dia e o horário. Ela recebe um código para consultar ou cancelar depois.',
    pts: ['Escolha de serviço e profissional', 'Confirmação com código de agendamento', 'Consulta e cancelamento pelo código, direto no perfil'],
  },
  {
    id: 'bento', tab: 'Bento ajuda', src: '/landing/bento-ajuda.jpg', w: 1024, h: 1280,
    alt: 'Painel do Bento com atalhos, lista de agendamentos próximos, notificação e chat de atendimento no perfil',
    title: 'O Bento organiza a sua agenda por você',
    text: 'Pergunte em linguagem simples: o que tenho hoje, qual o próximo, quais horários estão livres. Você também recebe avisos dos novos agendamentos.',
    pts: ['Atalhos: “O que tenho hoje?” e “Quem não veio?”', 'Notificação de novos agendamentos', 'Chat de atendimento no perfil para contato, agenda e cancelamento'],
  },
  {
    id: 'mascote', tab: 'Conheça o Bento', src: '/landing/bento-agenda.jpg', w: 720, h: 1280,
    alt: 'Mascote gato azul de óculos ao lado de um celular mostrando o chat do Bento',
    title: 'Um assistente de agenda com cara de amigo',
    text: 'O Bento é o assistente que vive dentro do seu painel. Ele responde sobre a agenda e ajuda a cancelar um horário quando preciso.',
    pts: ['Respostas rápidas sobre seus horários', 'Limpar histórico e cancelar horário em um toque', 'Disponível no painel, no celular'],
  },
];
function Agenda() {
  const [id, setId] = useState('cliente');
  const a = AGENDA.find(x => x.id === id);
  const items = AGENDA.map(x => ({ src: x.src, alt: x.alt, cap: x.title }));
  return (
    <section className="band agenda" id="agenda" aria-labelledby="h-agenda">
      <div className="wrap">
        <span className="eyebrow" style={{ background: 'rgba(255,255,255,.16)' }}>Agenda e Bento</span>
        <h2 id="h-agenda">Agenda online com um assistente que trabalha por você.</h2>
        <p className="lead" style={{ color: '#d3dcff' }}>Do agendamento do cliente à sua rotina do dia, tudo no mesmo perfil. Escolha uma aba e veja como funciona.</p>
        <div className="tabs" role="tablist" aria-label="Agenda e Bento">
          {AGENDA.map(x => <button key={x.id} role="tab" className="tab" aria-selected={x.id === id} onClick={() => setId(x.id)}>{x.tab}</button>)}
        </div>
        <div className="agrid" role="tabpanel">
          <div className="pcopy" key={a.id}>
            <h3>{a.title}</h3>
            <p>{a.text}</p>
            <ul className="checks">{a.pts.map(t => <li key={t}>{t}</li>)}</ul>
            <div className="row" style={{ marginTop: 28 }}><CtaLink className="btn btn-lime" >Quero agenda no meu perfil</CtaLink></div>
          </div>
          <button className="apic" onClick={() => zoom(items, AGENDA.indexOf(a))} aria-label="Ampliar imagem">
            <img key={a.id} src={a.src} alt={a.alt} width={a.w} height={a.h} />
          </button>
        </div>
      </div>
    </section>
  );
}


/* ---------- rodapé ---------- */
function Footer() {
  const [copied, setCopied] = useState(false);
  const timers = useRef<any[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.origin + '/'); } catch (e) {}
    setCopied(true); later(() => setCopied(false), 2200);
  };
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;
  const share = () => navigator.share({ title: 'AirNext', text: 'Conheça a AirNext: uma página no seu estilo, tudo em um link.', url: window.location.origin + '/' }).catch(() => {});
  const pick = id => window.dispatchEvent(new CustomEvent('airnext:profile', { detail: id }));
  const infos = [
    ['Sem app', 'Quem recebe abre direto no navegador, por link, QR Code ou NFC.'],
    ['Edite quando quiser', 'Mudou algo? Atualize pelo celular. O link continua o mesmo.'],
    ['Tudo em um lugar', 'Redes, loja, avaliação no Google, Wi-Fi, Pix e agenda no mesmo perfil.'],
  ];
  const legal = [['/sobre', 'Sobre'], ['/contato', 'Contato'], ['/politica-de-privacidade', 'Privacidade'], ['/termos-de-uso', 'Termos de Uso'], ['/politica-de-cookies', 'Cookies']];
  return (
    <div className="footwrap"><footer className="foot">
      <div className="wrap foot-cta">
        <div>
          <h2>Pronto para ter <em>tudo em um link?</em></h2>
          <p>Crie seu perfil grátis em minutos. Quando quiser mais, o Pro custa R$ 17,90 por mês.</p>
        </div>
        <div className="row">
          <CtaLink className="btn btn-lime">Cadastre grátis</CtaLink>
          <a className="btn btn-line" href="#planos" style={{ color: '#fff' }}>Confira os planos</a>
        </div>
      </div>
      <div className="wrap foot-top">
        <div className="foot-brand">
          <Brand dark />
          <p>Uma página no seu estilo, com tudo em um link para compartilhar. Cartões, placas e pulseiras com NFC e QR Code abrem o seu perfil no celular de qualquer pessoa.</p>
          <div className="row">
            <button className="btn btn-line fbtn" onClick={copy} style={{ color: '#fff' }} aria-live="polite">{copied ? 'Link copiado ✓' : 'Copiar link da página'}</button>
            {canShare && <button className="btn btn-line fbtn" onClick={share} style={{ color: '#fff' }}>Compartilhar</button>}
          </div>
          <div className="socials">
            <a href={INSTA_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram da AirNext" title="Instagram">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".7" fill="currentColor" /></svg>
            </a>
            <a href={'https://wa.me/' + WHATS} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp da AirNext" title="WhatsApp">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21l1.6-4.8A9 9 0 1 1 8 19.4L3 21z" /><path d="M9 8.5c0 3.5 3 6.500 6.500 6.500l1-1.500-2-1-.8.800c-1-.4-1.900-1.300-2.300-2.300l.8-.8-1-2z" fill="currentColor" stroke="none" /></svg>
            </a>
          </div>
        </div>
        <div className="finfo">
          {infos.map(([t, d], i) => <div key={t} className="fi"><span>0{i + 1}</span><b>{t}</b><p>{d}</p></div>)}
        </div>
      </div>
      <nav className="wrap foot-cols" aria-label="Rodapé">
        <div><h4>Produto</h4><ul><li><a href="#como">Como funciona</a></li><li><a href="#reais">Perfis feitos com a AirNext</a></li><li><a href="#negocios">Para negócios</a></li><li><a href="#agenda">Agenda e Bento</a></li><li><a href="#resultados">Estatísticas</a></li><li><a href="#planos">Planos · Pro R$ 17,90/mês</a></li></ul></div>
        <div><h4>Perfis</h4><ul>{SECTORS.map(p => <li key={p.id}><a href="#perfis" onClick={() => pick(p.id)}>{p.tab}</a></li>)}</ul></div>
        <div><h4>Produtos NFC</h4><ul>
          <li><Link to="/loja/pro">Cartão NFC</Link></li>
          <li><Link to="/loja/pet">Coleira inteligente</Link></li>
          <li><Link to="/loja/tag">Tag NFC</Link></li>
          <li><Link to="/loja/stand">Stand AirNext</Link></li>
          <li><Link to="/loja/kids">Pulseira NFC</Link></li>
          <li><Link to="/loja/hubgoogle">Placa de Avaliação Google</Link></li>
          <li><Link to="/loja">Ver toda a loja</Link></li>
        </ul></div>
        <div><h4>Empresa</h4><ul>
          <li><a href="#quem-somos">Quem somos</a></li>
          <li><Link to="/sobre">Sobre a AirNext</Link></li>
          <li><Link to="/o-que-e-nfc">O que é NFC</Link></li>
          <li><Link to="/blog">Blog</Link></li>
          <li><Link to="/loja/corporate">AirNext Corporate</Link></li>
          <li><Link to="/loja/evento">AirNext Evento</Link></li>
        </ul></div>
        <div><h4>Suporte</h4><ul>
          <li><Link to="/suporte">Suporte e tutoriais</Link></li>
          <li><a href="#faq">Perguntas frequentes</a></li>
          <li><Link to="/contato">Contato</Link></li>
          <li><a href={'https://wa.me/' + WHATS} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
          <li><a href={'mailto:' + EMAIL}>{EMAIL}</a></li>
          <li><a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer">Avaliar no Google</a></li>
        </ul></div>
      </nav>
      <div className="wrap foot-legal">
        <span>{LEGAL_CONFIG.legalName} · {LEGAL_CONFIG.address}</span>
        <span>Atendemos Balneário Camboriú, Itajaí, Camboriú e região, com envio para todo o Brasil.</span>
      </div>
      <div className="wrap foot-bottom">
        <span>© {new Date().getFullYear()} AirNext. Todos os direitos reservados.</span>
        <span className="legal-links">
          {legal.map(([to, t]) => <Link key={to} to={to}>{t}</Link>)}
          <Link to="/politica-de-trocas-e-entregas">Trocas e entregas</Link>
          <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))}>Configurações de cookies</button>
        </span>
        <a href="#topo">Voltar ao topo ↑</a>
      </div>
    </footer></div>
  );
}

/* ---------- progresso de rolagem, voltar ao topo e revelar ao rolar ---------- */
function Chrome() {
  const bar = useRef<any>(null);
  const [show, setShow] = useState(false);
  const [pct, setPct] = useState(0);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
        if (bar.current) bar.current.style.transform = 'scaleX(' + p + ')';
        setPct(p); setShow(window.scrollY > 700);
      });
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, []);
  const C = 2 * Math.PI * 26;
  return (
    <>
      <div className="progress" ref={bar} aria-hidden="true" />
      <button className="totop" data-show={show} aria-label="Voltar ao topo" tabIndex={show ? 0 : -1} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" stroke="rgba(255,255,255,.2)" /><circle cx="28" cy="28" r="26" stroke="#bff500" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} strokeLinecap="round" /></svg>
        <span className="arrow" aria-hidden="true">↑</span>
      </button>
    </>
  );
}

function useReveal(root) {
  useEffect(() => {
    if (!root.current || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = Array.from(root.current.querySelectorAll('.band .wrap > *, .step, .tile, .plan, .rcard, .ncard, .pcard, .dcard, .hcard, .qa, .foot-top > *, .foot-cols > div'))
      .filter((el: any) => el.getBoundingClientRect().top > window.innerHeight);
    if (!els.length) return;
    document.documentElement.classList.add('js');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    els.forEach((el: any) => { el.classList.add('reveal'); io.observe(el); });
    return () => { io.disconnect(); document.documentElement.classList.remove('js'); };
  }, []);
}

/* Fontes da landing (carregadas só nesta página) + fundo/tema do navegador. */
function usePageSetup() {
  useEffect(() => {
    const links: HTMLLinkElement[] = [];
    const add = (rel: string, href: string, cross = false) => {
      if (document.querySelector(`link[data-anx="${href}"]`)) return;
      const l = document.createElement('link');
      l.rel = rel; l.href = href; l.setAttribute('data-anx', href);
      if (cross) l.crossOrigin = 'anonymous';
      document.head.appendChild(l); links.push(l);
    };
    add('preconnect', 'https://fonts.googleapis.com');
    add('preconnect', 'https://fonts.gstatic.com', true);
    add('stylesheet', 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=DM+Sans:wght@400;500;700&display=swap');
    const root = document.documentElement;
    const prev = { html: root.style.backgroundColor, body: document.body.style.backgroundColor };
    root.classList.add('anx-page');
    root.style.backgroundColor = '#fff';
    document.body.style.backgroundColor = '#fff';
    const meta = document.querySelector('meta[name="theme-color"]');
    const prevMeta = meta ? meta.getAttribute('content') : null;
    if (meta) meta.setAttribute('content', '#2a56ff');
    return () => {
      root.classList.remove('anx-page');
      root.style.backgroundColor = prev.html;
      document.body.style.backgroundColor = prev.body;
      if (meta && prevMeta !== null) meta.setAttribute('content', prevMeta);
      links.forEach(l => l.remove());
    };
  }, []);
}

export default function HomePage() {
  const root = useRef<any>(null);
  usePageSetup();
  useReveal(root);
  return (
    <>
    <div className="anx" ref={root}>
      <Chrome />
      <Nav />
      <main>
        <Hero /><Profiles /><Marquee /><Quick /><Produtos /><Plans /><Problem /><How /><Reais /><Negocios /><Agenda /><Stats /><Depoimentos /><Faq /><QuemSomos /><Final />
      </main>
      <Footer />
      <Lightbox />
    </div>
    {/* Fora do .anx de propósito: o banner tem o próprio visual e não deve herdar os estilos da landing. */}
    <Suspense fallback={null}><CookieConsent /></Suspense>
    </>
  );
}
