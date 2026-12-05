declare module 'jalaali-js' {
  interface JalaliParts {
    jy: number;
    jm: number;
    jd: number;
  }

  interface GregorianParts {
    gy: number;
    gm: number;
    gd: number;
  }

  interface JalaaliApi {
    toJalaali(gy: number, gm: number, gd: number): JalaliParts;
    toGregorian(jy: number, jm: number, jd: number): GregorianParts;
    jalaaliMonthLength(jy: number, jm: number): number;
  }

  const jalaali: JalaaliApi;
  export default jalaali;
}
