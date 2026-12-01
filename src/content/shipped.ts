import data from 'virtual:question-bank';
import type { Bank } from './bank';

/** The question bank compiled into this build (verified questions only). */
export const bank = data as Bank;
