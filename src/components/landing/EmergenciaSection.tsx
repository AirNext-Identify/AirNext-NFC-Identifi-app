import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import AppleCarousel from './AppleCarousel';
import { AlertTriangle, ArrowRight, Baby, HeartPulse, MapPin, Nfc, PawPrint, Phone, ShieldAlert } from 'lucide-react';

const CARDS = [
  { icon: HeartPulse, title: 'Emergência de saúde', text: 'Alergias, medicamentos e contatos de confiança à vista de quem socorre, num toque, sem desbloquear nada.' },
  { icon: PawPrint, title: 'Pet perdido', text: 'Quem encontra aproxima o celular, vê os dados do tutor, aciona o Modo SOS e avisa você com a localização.' },
  { icon: Baby, title: 'Criança perdida', text: 'Na pulseira ou na mochila: qualquer pessoa liga para o responsável em segundos, sem precisar de app.' },
  { icon: ShieldAlert, title: 'Idosos e cuidadores', text: 'Informações importantes e contato SOS sempre à mão, para quem precisa de mais atenção no dia a dia.' },
];

const STEPS = [
  { icon: Nfc, t: 'Aproxime', d: 'O celular de quem ajuda lê a tag ou pulseira.' },
  { icon: AlertTriangle, t: 'Veja o essencial', d: 'A tela de emergência mostra o que importa primeiro.' },
  { icon: Phone, t: 'Ligue ou avise', d: 'Contato SOS e localização a um toque.' },
];

const TICKER = ['SOS', 'EMERGÊNCIA', 'PET PERDIDO', 'CRIANÇA PERDIDA', 'DADOS MÉDICOS', 'CONTATO SOS'];

export default function EmergenciaSection() {
  const reduce = useReducedMotion();
  return (
    <section id="emergencias" data-nofx className="acc-red on-dark relative overflow-hidden bg-[#0a0204] text-white">
      {/* Faixa de alerta */}
      <div className="relative overflow-hidden border-y border-[#ff3b30]/40 bg-[#e11d2e] py-2.5">
        <div className={`flex w-max gap-10 whitespace-nowrap text-xs font-black tracking-[0.3em] text-white ${reduce ? '' : 'svc-marquee'}`}>
          {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((t, i) => (
            <span key={i} className="flex items-center gap-10">{t}<span aria-hidden="true">•</span></span>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute left-1/2 top-24 h-[560px] w-[560px] -translate-x-1/2 rounded-full bg-[#e11d2e]/20 blur-[130px]" />

      <div className="relative mx-auto max-w-7xl px-5 py-20 md:px-6 md:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="text-center lg:text-left"
          >
            <p className="eyebrow mb-3 text-[#ff5a4d]">Emergências</p>
            <h2 className="h2-apple">Quando cada segundo conta, um toque basta.</h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-gray-400 md:text-lg lg:mx-0">
              Tags e pulseiras AirNext levam as informações certas até quem está por perto na hora do aperto: saúde, pet, criança e idosos.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
              <Link to="/loja" className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[#e11d2e] px-8 text-[15px] font-semibold text-white shadow-[0_14px_40px_-12px_rgba(225,29,46,0.8)] transition hover:bg-[#ff3b30] active:scale-95">
                Ver produtos de proteção <ArrowRight size={16} />
              </Link>
            </div>
          </motion.div>

          {/* Celular com tela de emergência */}
          <div className="relative mx-auto flex w-full max-w-[360px] items-center justify-center">
            {!reduce && (
              <>
                <span className="absolute h-72 w-72 animate-ping rounded-full border border-[#ff3b30]/40" style={{ animationDuration: '2.6s' }} />
                <span className="absolute h-96 w-96 rounded-full border border-[#ff3b30]/15" />
              </>
            )}
            <div className="relative w-[250px] overflow-hidden rounded-[38px] border-[6px] border-[#1c1c1e] bg-[#140507] shadow-[0_40px_90px_-30px_rgba(225,29,46,0.8)]">
              <div className="bg-gradient-to-b from-[#e11d2e] to-[#a3121f] px-4 pb-5 pt-9 text-center">
                <AlertTriangle size={26} className="mx-auto" />
                <p className="mt-1 text-lg font-black tracking-wide">EMERGÊNCIA</p>
                <p className="text-[11px] text-white/80">Ficha de exemplo</p>
              </div>
              <div className="space-y-2 p-3">
                {[
                  { l: 'Tipo sanguíneo', v: 'O+' },
                  { l: 'Alergias', v: 'Dipirona' },
                  { l: 'Contato SOS', v: 'Maria (filha)' },
                ].map(r => (
                  <div key={r.l} className="flex items-center justify-between rounded-2xl bg-white/5 px-3 py-2.5 text-[13px]">
                    <span className="text-gray-400">{r.l}</span>
                    <span className="font-bold">{r.v}</span>
                  </div>
                ))}
                <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#e11d2e] py-3 text-sm font-bold"><Phone size={15} /> Ligar agora</div>
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 py-2.5 text-[13px] font-semibold"><MapPin size={14} /> Enviar localização</div>
              </div>
            </div>
          </div>
        </div>

        {/* Cards + passos em slide */}
        <div className="-mx-5 mt-14 md:-mx-6 md:mt-20">
          <AppleCarousel label="Emergências com AirNext" dark>
            {[
              ...CARDS.map(c => (
                <div key={c.title} className="group flex w-full flex-col rounded-[28px] border border-[#ff3b30]/20 bg-gradient-to-b from-[#1a070a] to-[#0d0305] p-6 transition duration-300 hover:border-[#ff3b30]/60">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e11d2e]/15 text-[#ff5a4d] transition group-hover:bg-[#e11d2e] group-hover:text-white">
                    <c.icon size={24} />
                  </span>
                  <h3 className="mt-5 text-lg font-bold tracking-tight">{c.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-400">{c.text}</p>
                </div>
              )),
              ...STEPS.map((s, i) => (
                <div key={s.t} className="flex w-full flex-col rounded-[28px] bg-white/[0.06] p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e11d2e] text-sm font-black">{i + 1}</span>
                  <p className="mt-5 flex items-center gap-2 text-lg font-bold"><s.icon size={18} className="text-[#ff5a4d]" /> {s.t}</p>
                  <p className="mt-2 text-sm leading-relaxed text-gray-400">{s.d}</p>
                  <p className="mt-auto pt-5 text-[11px] font-bold uppercase tracking-widest text-[#ff5a4d]">Como funciona</p>
                </div>
              )),
            ]}
          </AppleCarousel>
        </div>
      </div>
    </section>
  );
}
