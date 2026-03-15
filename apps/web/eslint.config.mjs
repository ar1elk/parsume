import coreWebVitals from 'eslint-config-next/core-web-vitals';

const eslintConfig = [
  ...coreWebVitals,
  {
    settings: {
      react: {
        version: '19',
      },
    },
  },
];

export default eslintConfig;
