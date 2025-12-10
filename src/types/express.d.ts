declare global {
  namespace Express {
    interface Request {
      tenant?: any;
      authUser?: any;
    }
  }
}

export {};
