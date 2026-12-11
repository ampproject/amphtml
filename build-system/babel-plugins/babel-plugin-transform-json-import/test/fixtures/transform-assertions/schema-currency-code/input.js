import validateCurrencyCode from './currency-code.schema.json' with {type: 'json-schema'};

console./*OK*/ log(validateCurrencyCode('MXN'));
console./*OK*/ log(validateCurrencyCode('INVALID'));
