import validateFormatDate from './format-date.schema.json' with {type: 'json-schema'};

console./*OK*/ log(validateFormatDate('invalid'));
console./*OK*/ log(validateFormatDate('https://example.com'));
