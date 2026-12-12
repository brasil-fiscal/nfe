import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CancelaNFeUseCase } from '@nfe/application/use-cases/CancelaNFeUseCase';
import { CartaCorrecaoUseCase } from '@nfe/application/use-cases/CartaCorrecaoUseCase';
import { ManifestacaoUseCase } from '@nfe/application/use-cases/ManifestacaoUseCase';
import { InutilizaNFeUseCase } from '@nfe/application/use-cases/InutilizaNFeUseCase';
import { ConsultProtocolUseCase } from '@nfe/application/use-cases/ConsultProtocolUseCase';
import { DistribuicaoDFeUseCase } from '@nfe/application/use-cases/DistribuicaoDFeUseCase';
import { NFeError } from '@nfe/shared/errors/NFeError';
import type { CertificateData } from '@nfe/contracts/CertificateProvider';

/** CNPJ alfanumerico do exemplo oficial da Receita e uma chave de NF-e emitida por ele. */
const CNPJ = '12ABC34501DE35';
const CHAVE = '512607' + CNPJ + '550010000000011234567890';

const fakeCert: CertificateData = {
  pfx: Buffer.from('fake-pfx'),
  password: 'test',
  notAfter: new Date('2030-01-01'),
  privateKey: 'fake-key',
  certPem: 'fake-cert'
};

/** Deps que registram o envio; a resposta e irrelevante (so importa passar da validacao). */
function deps(): { enviados: string[]; d: never } {
  const enviados: string[] = [];
  const d = {
    certificate: { load: async (): Promise<CertificateData> => fakeCert },
    transport: {
      send: async (req: { xml: string }): Promise<never> => {
        enviados.push(req.xml);
        throw new Error('fim do teste');
      }
    },
    xmlSigner: { sign: (xml: string): string => xml },
    environment: 'homologation'
  };
  return { enviados, d: d as never };
}

async function chegaNaSefaz(chamada: (d: never) => Promise<unknown>): Promise<string> {
  const { enviados, d } = deps();
  await assert.rejects(chamada(d), /fim do teste/);
  assert.equal(enviados.length, 1, 'a validacao barrou antes do envio');
  return enviados[0];
}

describe('CNPJ alfanumerico nos servicos da NF-e', () => {
  it('cancelamento', async () => {
    const xml = await chegaNaSefaz((d) =>
      new CancelaNFeUseCase(d).execute({
        chaveAcesso: CHAVE,
        cnpj: CNPJ,
        protocolo: '151260000000001',
        justificativa: 'Erro na emissao da nota fiscal eletronica'
      })
    );
    assert.ok(xml.includes(`<CNPJ>${CNPJ}</CNPJ>`));
    assert.ok(xml.includes(`<chNFe>${CHAVE}</chNFe>`));
  });

  it('carta de correcao', async () => {
    await chegaNaSefaz((d) =>
      new CartaCorrecaoUseCase(d).execute({
        chaveAcesso: CHAVE,
        cnpj: CNPJ,
        correcao: 'Correcao do endereco de entrega do destinatario'
      })
    );
  });

  it('manifestacao do destinatario', async () => {
    await chegaNaSefaz((d) =>
      new ManifestacaoUseCase(d).ciencia({ chaveAcesso: CHAVE, cnpj: CNPJ })
    );
  });

  it('inutilizacao', async () => {
    await chegaNaSefaz((d) =>
      new InutilizaNFeUseCase(d).execute({
        cnpj: CNPJ,
        uf: 'MT',
        ano: 26,
        serie: 1,
        numeroInicial: 10,
        numeroFinal: 12,
        justificativa: 'Falha no sistema de numeracao das notas'
      })
    );
  });

  it('consulta por chave', async () => {
    await chegaNaSefaz((d) => new ConsultProtocolUseCase(d).execute(CHAVE));
  });

  it('distribuicao por NSU e por chave', async () => {
    await chegaNaSefaz((d) => new DistribuicaoDFeUseCase(d).consultarPorNSU(CNPJ, 'MT'));
    await chegaNaSefaz((d) => new DistribuicaoDFeUseCase(d).consultarPorChave(CNPJ, 'MT', CHAVE));
  });

  it('minuscula e letra fora das posicoes do CNPJ continuam barradas', async () => {
    const { enviados, d } = deps();
    const base = {
      protocolo: '151260000000001',
      justificativa: 'Erro na emissao da nota fiscal eletronica'
    };
    await assert.rejects(
      new CancelaNFeUseCase(d).execute({ ...base, chaveAcesso: CHAVE, cnpj: CNPJ.toLowerCase() }),
      NFeError
    );
    await assert.rejects(
      new CancelaNFeUseCase(d).execute({ ...base, chaveAcesso: 'A' + CHAVE.slice(1), cnpj: CNPJ }),
      NFeError
    );
    assert.equal(enviados.length, 0);
  });
});
