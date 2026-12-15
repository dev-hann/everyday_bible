import { VerseText } from './verse_text';

const VERSES = [
  '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 그를 믿는 자마다 멸망하지 않고 영생을 얻게 하려 하심이라',
  '하나님이 그 아들을 세상에 보내신 것은 세상을 심판하려 함이 아니요 그로 말미암아 세상이 구원을 얻게 하려 하심이라',
];

/** A passage as the Bible is set under the choices below it, so that what a choice does is seen at once. */
export function ReadingPreview() {
  return (
    <div className="px-5 py-4">
      <p className="text-sm text-muted-foreground">요한복음 3장</p>
      <div className="pt-3">
        {VERSES.map((text, at) => (
          <VerseText key={at} number={at + 16} text={text} />
        ))}
      </div>
    </div>
  );
}
