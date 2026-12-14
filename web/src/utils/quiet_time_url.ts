/** Where the meditation of `date` (`2026-12-13`) is: one audio a day, in the folder of its year. */
export function meditationUrl(date: string): string {
  const [year, month, day] = date.split('-');
  return `https://meditation.su.or.kr/meditation_mp3/${year}/${year}${month}${day}.mp3`;
}
