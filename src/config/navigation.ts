import React from 'react';
import {
  BatteryCharging,
  ListChecks,
  MessageSquareText,
  SlidersHorizontal,
} from 'lucide-react';
import type {AppTab} from '../types';
import cardTraduzirImg from '../assets/images/card_traduzir_1795989261621.jpg';
import cardDestravarImg from '../assets/images/card_destravar_1795989263174.jpg';
import cardRecarregarImg from '../assets/images/card_recarregar_1795989265226.jpg';
import cardRegularImg from '../assets/images/card_regular_1795989264612.jpg';

export type FeatureTab = Exclude<AppTab, 'inicio'>;

export interface FeatureNavItem {
  id: FeatureTab;
  title: string;
  description: string;
  icon: React.FC<{className?: string}>;
  image: string;
  imageAlt: string;
  fallbackGradient: string;
  bannerBg: string;
  accentText: string;
  accentDot: string;
  cardSize: 'tall' | 'compact';
}

export const FEATURE_ITEMS: FeatureNavItem[] = [
  {
    id: 'tradutor',
    title: 'Traduzir',
    description: 'decodifique contextos e escolha uma resposta clara',
    icon: MessageSquareText,
    image: cardTraduzirImg,
    imageAlt: 'Ilustração calma de montanhas em tons de azul lavanda sob a lua',
    fallbackGradient: 'from-[#8E97FD] via-[#7482E8] to-[#4C5BB8]',
    bannerBg: 'bg-[#ECEEFF] dark:bg-[#232740]',
    accentText: 'text-[#5A65D1] dark:text-[#9DA6FF]',
    accentDot: 'bg-[#7C86E8]',
    cardSize: 'tall',
  },
  {
    id: 'tarefas',
    title: 'Destravar',
    description: 'divida tarefas grandes em micro-passos',
    icon: ListChecks,
    image: cardDestravarImg,
    imageAlt: 'Ilustração serena de colinas em tons de outono âmbar e dourado',
    fallbackGradient: 'from-[#F7E8D0] via-[#E49D4C] to-[#B86A2B]',
    bannerBg: 'bg-[#FBF0E0] dark:bg-[#2F2721]',
    accentText: 'text-[#B56925] dark:text-[#F0B46E]',
    accentDot: 'bg-[#D98C3E]',
    cardSize: 'compact',
  },
  {
    id: 'bateria',
    title: 'Recarregar',
    description: 'check-in de bateria social e exaustão',
    icon: BatteryCharging,
    image: cardRecarregarImg,
    imageAlt: 'Ilustração serena de amanhecer dourado sobre o mar em tons de menta suave',
    fallbackGradient: 'from-[#C6F0DC] via-[#8AD6C7] to-[#4A8B84]',
    bannerBg: 'bg-[#E6F4F0] dark:bg-[#1E2E2E]',
    accentText: 'text-[#397E72] dark:text-[#7AC4B6]',
    accentDot: 'bg-[#5DA89A]',
    cardSize: 'compact',
  },
  {
    id: 'regulacao',
    title: 'Regular',
    description: 'cartões não verbais para momentos de overload sensorial',
    icon: SlidersHorizontal,
    image: cardRegularImg,
    imageAlt: 'Ilustração tranquila de colinas verde-sálvia com sol suave cor de pêssego',
    fallbackGradient: 'from-[#DEF0DC] via-[#A9C679] to-[#6E8B4B]',
    bannerBg: 'bg-[#EAF3E8] dark:bg-[#212D26]',
    accentText: 'text-[#4E7459] dark:text-[#8DC09C]',
    accentDot: 'bg-[#6E947A]',
    cardSize: 'tall',
  },
];

export function getFeatureById(tab: FeatureTab): FeatureNavItem {
  return FEATURE_ITEMS.find((item) => item.id === tab) ?? FEATURE_ITEMS[0];
}
