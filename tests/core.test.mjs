import test from 'node:test';
import assert from 'node:assert/strict';
import {hotels} from '../dist/data.js';
import {addDays,parseDate,validDates,nightsBetween,integerInRange,normalizeText,filterHotels,lowestRoomPrice,safeAssetUrl,quoteBooking,validateBooking,localDate} from '../dist/core.js';
const today='2026-12-02';
const valid={name:'نور أحمد',email:'nour@example.com',checkin:'2026-12-09',checkout:'2026-12-11',guests:'2',roomId:'sea',consent:true};
test('calendar dates use whole UTC days across leap years and month boundaries',()=>{
 assert.equal(addDays('2028-02-28',1),'2028-02-29');assert.equal(addDays('2026-12-31',1),'2027-01-01');assert.equal(nightsBetween('2026-12-31','2027-01-02'),2);assert.equal(localDate(new Date(2026,0,2)),'2026-01-02');
});
for(const date of ['2026-02-30','2026-13-01','2026-2-03','2026-12-02T00:00:00Z','','<script>'])test(`reject malformed calendar date: ${date}`,()=>assert.ok(Number.isNaN(parseDate(date))));
test('stay length: today allowed; 1 and 30 nights allowed; past, same day, reverse and 31 rejected',()=>{
 assert.ok(validDates(today,'2026-12-03',today));assert.ok(validDates(today,'2027-01-01',today));
 for(const [a,b]of [['2026-12-01','2026-12-03'],[today,today],['2026-12-03',today],[today,'2027-01-02']])assert.equal(validDates(a,b,today),false);
});
test('integer validation rejects coercion attacks, decimals, signs, infinity and booleans',()=>{
 for(const x of ['2e0','2.0','+2',' 2','2x',true,Infinity,NaN,'',null,0,5])assert.equal(integerInRange(x,1,4),false, String(x));assert.ok(integerInRange('2',1,4));
});
test('Arabic search tolerates diacritics and alef variations',()=>{assert.equal(normalizeText('  إِسْكَنْدَرِيَّة '),'اسكندرية');assert.equal(filterHotels(hotels,{query:'الإسكندرية'}).length,1);});
test('destination, amenities, rating, cancellation and favorites combine',()=>{
 assert.deepEqual(filterHotels(hotels,{destination:'hurghada',requiredAmenities:['pool','beach'],minRating:9,freeCancel:true}).map(h=>h.id),['coral-house']);
 assert.deepEqual(filterHotels(hotels,{favoritesOnly:true,favorites:new Set(['siwa-palms'])}).map(h=>h.id),['siwa-palms']);
 assert.equal(filterHotels(hotels,{query:'لا يوجد هذا الفندق'}).length,0);
});
test('budget and sorting use the cheapest room that fits guests, without mutating data',()=>{
 const order=hotels.map(h=>h.id);const list=filterHotels(hotels,{sort:'price-asc',guests:4});assert.equal(list[0].id,'siwa-palms');assert.equal(lowestRoomPrice(hotels[0],4),4700);assert.equal(filterHotels(hotels,{destination:'hurghada',maxPrice:4000,guests:4}).length,0);assert.deepEqual(hotels.map(h=>h.id),order);
});
test('quote derives total from known catalog price, room and nights',()=>{const q=quoteBooking(hotels[0],'family','2026-12-09','2026-12-12',4,today);assert.equal(q.nightly,4700);assert.equal(q.nights,3);assert.equal(q.total,14100);assert.equal(q.taxes,0);});
test('quote rejects foreign room IDs, overcapacity and invalid dates',()=>{
 for(const args of [['evil','2026-12-09','2026-12-12',2],['sea','2026-12-09','2026-12-12',3],['sea',today,today,2]])assert.throws(()=>quoteBooking(hotels[0],...args,today),/INVALID_BOOKING/);
});
test('booking accepts Arabic names and a valid complete booking',()=>assert.deepEqual(validateBooking(valid,hotels[0],today),{}));
for(const [key,value,error]of [['name','<img src=x onerror=alert(1)>','name'],['name','A','name'],['name','x'.repeat(81),'name'],['email','a@b','email'],['email','a@b.com\nBcc:x@y.com','email'],['email','<svg>@x.com','email'],['checkin','2020-01-01','dates'],['guests','3','guests'],['guests','1e0','guests'],['roomId','classic','room'],['consent','true','consent']])test(`booking rejects invalid ${key}: ${String(value).slice(0,35)}`,()=>assert.ok(validateBooking({...valid,[key]:value},hotels[0],today)[error]));
for(const url of ['javascript:alert(1)','data:image/svg+xml,<svg onload=alert(1)>','https://evil.example/x.jpg','//evil.example/x.jpg','assets/../core.js','assets/%2e%2e/x.jpg','assets/x.svg#x','assets/x.jpg?x=1','assets\\x.jpg','ASSETS/x.jpg','assets/x.jpg\n'])test(`asset URL rejects ${url}`,()=>assert.equal(safeAssetUrl(url),'assets/mark.svg'));
test('asset URL accepts only known local shapes',()=>assert.equal(safeAssetUrl('assets/hero.jpg'),'assets/hero.jpg'));
test('booking rejects an email containing multiple at signs',()=>assert.ok(validateBooking({...valid,email:'a@b@c.com'},hotels[0],today).email));
