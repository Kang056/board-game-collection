/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: '嚴禁任何循環依賴（Circular Dependencies）',
      from: {},
      to: { circular: true },
    },
    {
      name: 'types-layer-zero-dependency',
      severity: 'error',
      comment: 'Layer 0 (src/types) 必須為零依賴純型別契約',
      from: { path: '^src/types/' },
      to: { path: '^src/(?!types/)' },
    },
    {
      name: 'utils-no-data-or-upper-layers',
      severity: 'error',
      comment:
        'Layer 1 (src/utils) 僅能依賴 types 與同層 utils，嚴禁匯入 data、composables、components、views 或 router',
      from: { path: '^src/utils/' },
      to: { path: '^src/(data|composables|components|views|router)/' },
    },
    {
      name: 'data-no-upper-layers',
      severity: 'error',
      comment: 'Layer 1 (src/data) 僅能依賴 types 與同層 data',
      from: { path: '^src/data/' },
      to: { path: '^src/(utils|composables|components|views|router)/' },
    },
    {
      name: 'composables-no-ui-layers',
      severity: 'error',
      comment: 'Layer 2 (src/composables) 嚴禁反向依賴 components、views 或 router',
      from: { path: '^src/composables/' },
      to: { path: '^src/(components|views|router)/' },
    },
    {
      name: 'ui-components-strict-isolation',
      severity: 'error',
      comment:
        'src/components/ui 基礎共用元件嚴禁依賴 data、composables、views、router 或任何領域元件',
      from: { path: '^src/components/ui/' },
      to: {
        path: '^src/(data|composables|views|router|components/(?!ui/))',
      },
    },
    {
      name: 'components-no-direct-data-or-views',
      severity: 'error',
      comment: 'Layer 3 (src/components) 嚴禁直接匯入 src/data、src/views 或 src/router',
      from: { path: '^src/components/' },
      to: { path: '^src/(data|views|router)/' },
    },
    {
      name: 'views-no-router-config',
      severity: 'error',
      comment: 'Layer 4 (src/views) 不可直接反向匯入 src/router 設定檔（請使用 vue-router hooks）',
      from: { path: '^src/views/' },
      to: { path: '^src/router/' },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.app.json',
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
    },
  },
};
