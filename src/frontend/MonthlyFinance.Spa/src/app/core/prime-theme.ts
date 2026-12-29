import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

export const BrandPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#edf0ff',
      100: '#d8e2ff',
      200: '#b1c6f8',
      300: '#96abdc',
      400: '#7b91c0',
      500: '#4f6fa8',
      600: '#2b416b',
      700: '#243b64',
      800: '#183059',
      900: '#0a1b36',
      950: '#001a41'
    },
    colorScheme: {
      light: {
        surface: { 0: '#ffffff', 50: '#f6f8fb', 100: '#eef1f6', 200: '#e2e6ec', 300: '#cbd2dc', 400: '#9aa5b8', 500: '#7c8696', 600: '#4b5563', 700: '#374151', 800: '#1f2937', 900: '#111827', 950: '#0c1118' },
        primary: { color: '{primary.600}', contrastColor: '#ffffff', hoverColor: '{primary.700}', activeColor: '{primary.800}' }
      },
      dark: {
        surface: { 0: '#ffffff', 50: '#e8ecf3', 100: '#cfd6e2', 200: '#aeb7c6', 300: '#7c8799', 400: '#5d6a7e', 500: '#3b475a', 600: '#273244', 700: '#202b3b', 800: '#192231', 900: '#131a24', 950: '#0c1118' },
        primary: { color: '{primary.500}', contrastColor: '#ffffff', hoverColor: '{primary.400}', activeColor: '{primary.300}' }
      }
    }
  }
});

export const PT_BR = {
  firstDayOfWeek: 0,
  dayNames: ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'],
  dayNamesShort: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'],
  dayNamesMin: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'],
  monthNames: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  monthNamesShort: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
  today: 'Hoje',
  clear: 'Limpar',
  weekHeader: 'Sem',
  dateFormat: 'dd/mm/yy',
  apply: 'Aplicar',
  cancel: 'Cancelar',
  accept: 'Sim',
  reject: 'Não',
  emptyMessage: 'Nenhum resultado',
  emptyFilterMessage: 'Nenhum resultado'
};
