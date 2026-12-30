import { Story } from '../types';
import { BLIPPI_STORIES } from './blippiStories';
import { PEPPA_STORIES } from './peppaStories';

export const HERO_ILLUSTRATION_URL = '/src/assets/images/hero_masal_world_1798648678094.jpg';

export const DEFAULT_STORIES: Story[] = [...BLIPPI_STORIES, ...PEPPA_STORIES];

export const ILLUSTRATION_OPTIONS: { key: string; label: string; group: string }[] = [
  // Blippi sahneleri
  { key: 'b-car-1', label: 'Araba · Garaj ve Hazırlık', group: 'Blippi' },
  { key: 'b-car-3', label: 'Araba · Trafik Işıkları', group: 'Blippi' },
  { key: 'b-car-5', label: 'Araba · Köpüklü Yıkama', group: 'Blippi' },
  { key: 'b-zoo-1', label: 'Hayvanat Bahçesi · Giriş ve Ağaçlar', group: 'Blippi' },
  { key: 'b-zoo-3', label: 'Hayvanat Bahçesi · Su Havuzu', group: 'Blippi' },
  { key: 'b-color-1', label: 'Renkler · Boya Kavanozları', group: 'Blippi' },
  { key: 'b-color-6', label: 'Renkler · Gökkuşağı', group: 'Blippi' },
  { key: 'b-train-1', label: 'Tren · İstasyon ve Raylar', group: 'Blippi' },
  { key: 'b-train-4', label: 'Tren · Tünel ve Işıklar', group: 'Blippi' },
  { key: 'b-fire-1', label: 'İtfaiye · İstasyon ve Araç', group: 'Blippi' },
  { key: 'b-fire-4', label: 'İtfaiye · Su Damlaları ve Gökkuşağı', group: 'Blippi' },
  { key: 'b-dino-1', label: 'Dinozorlar · Büyüteç ve Vadi', group: 'Blippi' },
  { key: 'b-dino-4', label: 'Dinozorlar · Fosiller ve Taşlar', group: 'Blippi' },
  // Peppa Pig sahneleri
  { key: 'p-day-1', label: 'Eğlenceli Gün · Tepe Evi', group: 'Peppa Pig' },
  { key: 'p-day-2', label: 'Eğlenceli Gün · Baloncuklar', group: 'Peppa Pig' },
  { key: 'p-rain-1', label: 'Yağmurlu Gün · Şemsiye ve Damlalar', group: 'Peppa Pig' },
  { key: 'p-rain-6', label: 'Yağmurlu Gün · Gökkuşağı', group: 'Peppa Pig' },
  { key: 'p-picnic-1', label: 'Aile Pikniği · Sepet ve Örtü', group: 'Peppa Pig' },
  { key: 'p-play-1', label: 'Oyun Parkı · Salıncak ve Kaydırak', group: 'Peppa Pig' },
  { key: 'p-bday-1', label: 'Doğum Günü · Pasta ve Bayraklar', group: 'Peppa Pig' },
  { key: 'p-hol-1', label: 'Tatil · Plaj Şemsiyesi ve Deniz', group: 'Peppa Pig' },
  { key: 'p-hol-4', label: 'Tatil · Kumdan Şato', group: 'Peppa Pig' },
];
