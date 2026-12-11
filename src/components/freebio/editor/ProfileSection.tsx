import { FREE_BIO_MAX_BIO, FREE_BIO_MAX_CARGO, FREE_BIO_MAX_NAME, resolveLayout } from '../../../lib/freeBio';
import type { BioDraft } from './useBioDraft';
import { Block, Field, ImageField, Panel, Slider, Toggle, inputCls } from './ui';

export default function ProfileSection({ d }: { d: BioDraft }) {
  const { data, set, setDesign, upload, busy } = d;
  const design = resolveLayout(data).design;

  return (
    <Panel title="Perfil" description="O que aparece no topo da sua página: foto, capa, nome e bio.">
      <Block title="Imagens">
        <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
          <ImageField
            label="Foto de perfil"
            value={data.foto}
            busy={busy === 'foto'}
            onPick={async f => { const u = await upload(f, 'foto'); if (u) set({ foto: u }); }}
            onRemove={() => set({ foto: undefined })}
          />
          <ImageField
            label="Capa"
            hint="Faixa no topo da página. Dá para tirar em Layout."
            value={data.capa}
            busy={busy === 'capa'}
            onPick={async f => { const u = await upload(f, 'capa'); if (u) set({ capa: u }); }}
            onRemove={() => set({ capa: undefined })}
          />
        </div>
      </Block>

      <Block title="Nome" hint="Escreva o nome ou use o seu logo no lugar dele. Com logo, o nome em texto não aparece na página.">
        <Field label="Nome" htmlFor="fb-nome">
          <input id="fb-nome" className={inputCls} maxLength={FREE_BIO_MAX_NAME} value={data.nome || ''} onChange={e => set({ nome: e.target.value })} placeholder="Como quer aparecer" />
        </Field>
        <ImageField
          label="Logo no lugar do nome (opcional)"
          hint="Use PNG com fundo transparente. Para a foto de perfil sumir, vá em Foto do perfil."
          value={design.nameImage}
          contain
          aspect="h-24"
          busy={busy === 'logo-nome'}
          onPick={async f => { const u = await upload(f, 'logo-nome'); if (u) setDesign({ nameImage: u }); }}
          onRemove={() => setDesign({ nameImage: undefined, nameImageSize: undefined })}
        />
        {design.nameImage && (
          <Slider label="Altura do logo" value={design.nameImageSize} min={28} max={160} unit=" px" onChange={v => setDesign({ nameImageSize: v })} />
        )}
      </Block>

      <Block title="Sobre você">
        <Field label="Cargo ou profissão" hint="(opcional)" htmlFor="fb-cargo">
          <input id="fb-cargo" className={inputCls} maxLength={FREE_BIO_MAX_CARGO} value={data.cargo || ''} onChange={e => set({ cargo: e.target.value })} placeholder="Ex.: Designer, Barbeiro, Professora" />
        </Field>
        <Toggle
          label="Mostrar cargo ou categoria na página"
          hint="Desligado, o texto fica salvo mas some da página e do cartão de compartilhar."
          checked={design.showCargo}
          onChange={v => setDesign({ showCargo: v })}
        />
        <Field label="Bio" hint={`${(data.bio || '').length}/${FREE_BIO_MAX_BIO}`} htmlFor="fb-bio">
          <textarea id="fb-bio" rows={3} className={inputCls} maxLength={FREE_BIO_MAX_BIO} value={data.bio || ''} onChange={e => set({ bio: e.target.value })} placeholder="Conte em poucas palavras quem você é" />
        </Field>
      </Block>
    </Panel>
  );
}
