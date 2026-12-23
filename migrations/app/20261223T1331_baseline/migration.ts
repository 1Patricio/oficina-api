#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/380898f77d20ded3678fc0179260a2faf941def54615b5724ea7751cdd2c9970/contract';
import endContract from '../../snapshots/380898f77d20ded3678fc0179260a2faf941def54615b5724ea7751cdd2c9970/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'status_orcamento',
        members: ['PENDENTE', 'APROVADO', 'REJEITADO'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'status_ordem_servico',
        members: [
          'RECEBIDA',
          'DIAGNOSTICO',
          'AGUARDANDO_APROVACAO',
          'EXECUCAO',
          'FINALIZADA',
          'ENTREGUE',
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'clientes',
        columns: [
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('deleted_at', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('documento', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('email', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'itens_material',
        columns: [
          col('material_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ordem_servico_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('preco_unitario_centavos', 'int4', {
            notNull: true,
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('quantidade', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['ordem_servico_id', 'material_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'itens_servico',
        columns: [
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ordem_servico_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('preco_centavos', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('servico_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['ordem_servico_id', 'servico_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'itens_servico_materiais',
        columns: [
          col('material_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('ordem_servico_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantidade', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('servico_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['ordem_servico_id', 'servico_id', 'material_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'materiais',
        columns: [
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('deleted_at', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('estoque', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('preco_unitario_centavos', 'int4', {
            notNull: true,
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'orcamentos',
        columns: [
          col('data_envio', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('data_resposta', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('ordem_servico_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', '"status_orcamento"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'status_orcamento' } },
          }),
          col('valor_centavos', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ordens_servico',
        columns: [
          col('cliente_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('data_entrega', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('data_finalizacao', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('data_inicio', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('data_recebimento', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('numero', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', '"status_ordem_servico"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'status_ordem_servico' } },
          }),
          col('veiculo_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'servico_materiais',
        columns: [
          col('material_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantidade', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('servico_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['servico_id', 'material_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'servicos',
        columns: [
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('deleted_at', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('descricao', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('preco_centavos', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'usuarios',
        columns: [
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('senha', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'veiculos',
        columns: [
          col('ano', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('cliente_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('deleted_at', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('marca', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('modelo', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('placa', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'clientes',
        index: 'clientes_documento_key',
        columns: ['documento'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'orcamentos',
        index: 'orcamentos_ordem_servico_id_idx',
        columns: ['ordem_servico_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ordens_servico',
        index: 'ordens_servico_numero_key',
        columns: ['numero'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'usuarios',
        index: 'usuarios_email_key',
        columns: ['email'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'veiculos',
        index: 'veiculos_placa_key',
        columns: ['placa'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'itens_material',
        foreignKey: {
          name: 'itens_material_ordem_servico_id_fkey',
          columns: ['ordem_servico_id'],
          references: { schema: 'public', table: 'ordens_servico', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'itens_material',
        foreignKey: {
          name: 'itens_material_material_id_fkey',
          columns: ['material_id'],
          references: { schema: 'public', table: 'materiais', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'itens_servico',
        foreignKey: {
          name: 'itens_servico_ordem_servico_id_fkey',
          columns: ['ordem_servico_id'],
          references: { schema: 'public', table: 'ordens_servico', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'itens_servico',
        foreignKey: {
          name: 'itens_servico_servico_id_fkey',
          columns: ['servico_id'],
          references: { schema: 'public', table: 'servicos', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'itens_servico_materiais',
        foreignKey: {
          name: 'itens_servico_materiais_ordem_servico_id_servico_id_fkey',
          columns: ['ordem_servico_id', 'servico_id'],
          references: {
            schema: 'public',
            table: 'itens_servico',
            columns: ['ordem_servico_id', 'servico_id'],
          },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'itens_servico_materiais',
        foreignKey: {
          name: 'itens_servico_materiais_material_id_fkey',
          columns: ['material_id'],
          references: { schema: 'public', table: 'materiais', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'orcamentos',
        foreignKey: {
          name: 'orcamentos_ordem_servico_id_fkey',
          columns: ['ordem_servico_id'],
          references: { schema: 'public', table: 'ordens_servico', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ordens_servico',
        foreignKey: {
          name: 'ordens_servico_cliente_id_fkey',
          columns: ['cliente_id'],
          references: { schema: 'public', table: 'clientes', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ordens_servico',
        foreignKey: {
          name: 'ordens_servico_veiculo_id_fkey',
          columns: ['veiculo_id'],
          references: { schema: 'public', table: 'veiculos', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'servico_materiais',
        foreignKey: {
          name: 'servico_materiais_servico_id_fkey',
          columns: ['servico_id'],
          references: { schema: 'public', table: 'servicos', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'servico_materiais',
        foreignKey: {
          name: 'servico_materiais_material_id_fkey',
          columns: ['material_id'],
          references: { schema: 'public', table: 'materiais', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'veiculos',
        foreignKey: {
          name: 'veiculos_cliente_id_fkey',
          columns: ['cliente_id'],
          references: { schema: 'public', table: 'clientes', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
