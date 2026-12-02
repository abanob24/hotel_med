export const MAX_NIGHTS = 30;
export const DATE_ERROR = 'اختر تاريخ وصول من اليوم أو بعده، ومغادرة بعد الوصول، لمدة لا تتجاوز 30 ليلة.';
export function localDate(date = new Date()) {
 return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function addDays(value, days) {
 const timestamp = parseDate(value);
 return Number.isFinite(timestamp) ? new Date(timestamp + days * 86400000).toISOString().slice(0,10) : '';
}
export function parseDate(value) {
 if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
 const timestamp = Date.parse(`${value}T00:00:00Z`);
 return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0,10) === value ? timestamp : NaN;
}
export function nightsBetween(start,end) { return (parseDate(end)-parseDate(start))/86400000; }
export function validDates(start,end,today=localDate()) {
 const nights=nightsBetween(start,end);
 return Number.isFinite(parseDate(today)) && Number.isInteger(nights) && start>=today && nights>=1 && nights<=MAX_NIGHTS;
}
export function integerInRange(value,min,max) {
 return (typeof value==='number' || typeof value==='string') && /^\d+$/.test(String(value)) && Number.isSafeInteger(Number(value)) && Number(value)>=min && Number(value)<=max;
}
export function normalizeText(value) {
 return String(value ?? '').normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').trim().slice(0,80);
}
export function lowestRoomPrice(hotel,guests=1) {
 const prices=hotel.rooms.filter(r=>r.capacity>=Number(guests)).map(r=>hotel.price+r.surcharge);
 return prices.length?Math.min(...prices):Infinity;
}
export function filterHotels(list,filters={}) {
 const {destination='all',query='',maxPrice=6000,requiredAmenities=[],minRating=0,freeCancel=false,guests=1,favoritesOnly=false,favorites=new Set(),sort='recommended'}=filters;
 const q=normalizeText(query);
 const result=list.filter(h => (destination==='all'||h.city===destination) && (!q||normalizeText(`${h.name} ${h.location} ${h.tagline} ${h.description}`).includes(q)) && lowestRoomPrice(h,guests)<=Number(maxPrice) && h.rating>=Number(minRating) && (!freeCancel||h.cancel) && h.capacity>=Number(guests) && requiredAmenities.every(a=>h.amenities.includes(a)) && (!favoritesOnly||favorites.has(h.id)));
 if(sort==='price-asc') result.sort((a,b)=>lowestRoomPrice(a,guests)-lowestRoomPrice(b,guests));
 if(sort==='price-desc') result.sort((a,b)=>lowestRoomPrice(b,guests)-lowestRoomPrice(a,guests));
 if(sort==='rating') result.sort((a,b)=>b.rating-a.rating);
 return result;
}
// Reject schemes, cross-origin paths, credentials, encoded path tricks and traversal.
// Only local, allowlisted image formats are permitted by the UI.
export function safeAssetUrl(value) {
 if(typeof value!=='string'|| !/^assets\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp|svg)$/.test(value)) return 'assets/mark.svg';
 return value;
}
export function createTextElement(document,tag,text,className='') {
 const element=document.createElement(tag);
 element.textContent=String(text??'');
 if(className) element.className=className;
 return element;
}
export function quoteBooking(hotel,roomId,start,end,guests,today=localDate()) {
 const room=hotel?.rooms.find(r=>r.id===roomId);
 if(!hotel||!room||!validDates(start,end,today)||!integerInRange(guests,1,4)||Number(guests)>room.capacity) throw new Error('INVALID_BOOKING');
 const nights=nightsBetween(start,end), nightly=hotel.price+room.surcharge;
 if(!Number.isSafeInteger(nightly)||nightly<=0) throw new Error('INVALID_PRICE');
 // Demo prices include the illustrative taxes: never add a hidden fee.
 return {nights,nightly,subtotal:nightly*nights,taxes:0,total:nightly*nights,room};
}
export function validateBooking(input,hotel,today=localDate()) {
 const errors={};
 const name=typeof input.name==='string'?input.name.trim():'';
 if(name.length<2||name.length>80||!/[\p{L}]/u.test(name)||/[<>\u0000-\u001f\u007f]/.test(name)) errors.name='اكتب اسمًا صحيحًا من حرفين إلى 80 حرفًا، بدون رموز HTML.';
 const email=typeof input.email==='string'?input.email.trim():'';
 if(email.length>254||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email)||/[<>\u0000-\u001f\u007f]/.test(email)) errors.email='اكتب بريدًا إلكترونيًا صحيحًا، مثل name@example.com.';
 if(!validDates(input.checkin,input.checkout,today)) errors.dates=DATE_ERROR;
 const room=hotel?.rooms.find(r=>r.id===input.roomId);
 if(!room) errors.room='اختر غرفة متاحة في هذا الفندق.';
 if(!integerInRange(input.guests,1,4)|| (room&&Number(input.guests)>room.capacity)) errors.guests='عدد الضيوف أكبر من سعة الغرفة أو غير صحيح.';
 if(input.consent!==true) errors.consent='أكّد فهمك أن هذه تجربة ولا تُجري حجزًا حقيقيًا.';
 return errors;
}
