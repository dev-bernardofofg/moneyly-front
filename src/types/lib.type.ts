import type { LucideProps } from 'lucide-react';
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

export interface FailedQueueItem {
  resolve: (value?: any) => void;
  reject: (error?: any) => void;
}

export interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export interface RefreshData {
  user?: any;
  accessToken?: string;
}

export interface RefreshResponse {
  data?: RefreshData;
  message?: string;
  error?: string;
}

export interface ErrorWithMessage {
  message: string;
}
