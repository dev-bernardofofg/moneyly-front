import type { LucideIcon, LucideProps } from 'lucide-react';
import type { ForwardRefExoticComponent, RefAttributes } from 'react';
import type { InternalAxiosRequestConfig } from 'axios';

export type CookieOptions = {
  expires?: number | Date | string;
  path?: string;
  domain?: string;
  secure?: boolean;
  sameSite?: 'strict' | 'lax' | 'none';
  expiresInMinutes?: number;
};

export type IconType = ForwardRefExoticComponent<
  Omit<LucideProps, 'ref'> & RefAttributes<SVGSVGElement>
>;

export interface IFailedQueueItem {
  resolve: (value?: any) => void;
  reject: (error?: any) => void;
}

export interface IRetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export interface IErrorWithMessage {
  message: string;
}

// Substituto de window.location nos testes de sessão.
export interface ILocationStub {
  href: string;
}

export interface IScaleSearch {
  fits: (scale: number) => boolean;
  ceiling: number;
}

export interface IUndetailedBill {
  total: number;
  categories: { amount: number }[];
}

export interface ICategoryStyle {
  Icon: LucideIcon;
  color: string;
}
