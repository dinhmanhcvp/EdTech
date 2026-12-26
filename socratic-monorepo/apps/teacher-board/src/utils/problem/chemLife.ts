/** Đề Hóa, Sinh đọc bằng lời → mô hình. Hóa ở `chemText`, Sinh ở `lifeText`. */
import {chem} from './chemText';
import {life} from './lifeText';
import type {Reader} from './index';

export const chemLife: Reader = (p) => life(p) ?? chem(p);
