import {hotels,amenities} from './data.js';
import {localDate,addDays,validDates,DATE_ERROR,integerInRange,filterHotels,lowestRoomPrice,safeAssetUrl,createTextElement,quoteBooking,validateBooking} from './core.js';

export function initApp(doc,win) {
 const $=id=>doc.getElementById(id), money=value=>new Intl.NumberFormat('en-US').format(value);
 const el=(tag,text='',className='')=>createTextElement(doc,tag,text,className);
 const append=(parent,...children)=>{parent.append(...children);return parent;};
 const button=(text,className,action)=>{const b=el('button',text,className);b.type='button';b.addEventListener('click',action);return b;};
 const image=(hotel,className='')=>{const img=el('img','',className);img.src=safeAssetUrl(hotel.image);img.alt=hotel.alt;img.loading='lazy';img.addEventListener('error',()=>{if(!img.src.endsWith('mark.svg'))img.src='assets/mark.svg';},{once:true});return img;};
 const favorites=new Set(); let savedOnly=false, toastTimer, bookingHotel=null, bookingInput=null, opener=null;
 const today=localDate(); $('checkin').value=addDays(today,7);$('checkout').value=addDays(today,9);$('checkin').min=today;$('checkout').min=addDays($('checkin').value,1);
 const searchValues=()=>({destination:$('destination').value,checkin:$('checkin').value,checkout:$('checkout').value,guests:$('guests').value});
 function toast(text){$('toast').textContent=text;$('toast').hidden=false;win.clearTimeout(toastTimer);toastTimer=win.setTimeout(()=>$('toast').hidden=true,2800);}
 function close(dialog){dialog.close();if(opener?.isConnected)opener.focus();}
 function open(dialog,trigger){opener=trigger||doc.activeElement;dialog.showModal();dialog.querySelector('button')?.focus();}
 doc.querySelectorAll('.close-dialog').forEach(b=>b.addEventListener('click',()=>close(b.closest('dialog'))));
 doc.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close(d);}}));
 function rating(hotel){return append(el('div','','rating-row'),el('span',hotel.rating.toFixed(1),'rating-score'),el('strong',hotel.rating>=9?'ممتاز':'جيد جدًا'),el('span',`(${hotel.reviews} تقييم توضيحي)`,'review-count'));}
 function tags(hotel,all=false){const group=el('div','','amenity-tags');for(const key of (all?hotel.amenities:hotel.amenities.slice(0,3)))group.append(el('span',amenities[key]));return group;}
 function priceBlock(value){const block=el('div');const p=el('div',money(value),'price');p.append(el('small','ج.م / ليلة'));append(block,p,el('div','شامل الضرائب التوضيحية','price-caption'));return block;}
 function toggleFavorite(id,btn){if(favorites.has(id))favorites.delete(id);else favorites.add(id);const saved=favorites.has(id);if(btn){btn.textContent=saved?'♥':'♡';btn.setAttribute('aria-pressed',String(saved));btn.setAttribute('aria-label',`${saved?'إزالة':'حفظ'} ${hotels.find(h=>h.id===id).name} ${saved?'من':'في'} المفضلة`);} $('saved-count').textContent=String(favorites.size);toast(saved?'أُضيفت الإقامة إلى مفضلتك لهذه الجلسة':'أُزيلت الإقامة من المفضلة');if(savedOnly)render();}
 function card(h){
  const article=el('article','','hotel-card');const media=el('div','','hotel-media');
  const fav=button(favorites.has(h.id)?'♥':'♡','favorite',()=>toggleFavorite(h.id,fav));fav.setAttribute('aria-pressed',String(favorites.has(h.id)));fav.setAttribute('aria-label',`${favorites.has(h.id)?'إزالة':'حفظ'} ${h.name} ${favorites.has(h.id)?'من':'في'} المفضلة`);
  append(media,image(h),el('span',h.badge,'hotel-badge'),fav);
  const body=el('div','','hotel-body');const title=el('h3',h.name,'hotel-title');
  const stars=el('span','★'.repeat(h.stars),'hotel-stars');stars.setAttribute('aria-label',`${h.stars} نجوم، تصنيف توضيحي`);
  append(body,el('p',h.location,'hotel-location'),append(el('div','','hotel-title-row'),title,stars),el('p',h.tagline,'hotel-description'),rating(h),tags(h));
  const details=button('اكتشف الإقامة','btn btn-outline-primary',()=>showDetails(h,details));details.setAttribute('aria-label',`اكتشف تفاصيل ${h.name}`);
  body.append(append(el('div','','hotel-bottom'),priceBlock(lowestRoomPrice(h,$('guests').value)),details));return append(article,media,body);
 }
 function render(){
  const list=filterHotels(hotels,{destination:$('destination').value,query:$('hotel-query').value,maxPrice:$('max-price').value,requiredAmenities:[...doc.querySelectorAll('input[name=amenity]:checked')].map(c=>c.value),minRating:$('high-rating').checked?9:0,freeCancel:$('free-cancel').checked,guests:$('guests').value,favoritesOnly:savedOnly,favorites,sort:$('sort').value});
  $('hotel-grid').replaceChildren(...list.map(card));$('empty-state').hidden=list.length>0;$('result-count').textContent=`${list.length} إقامات ${savedOnly?'في مفضلتك':'لتختار منها'} · الأسعار لليلة واحدة`;
  $('price-value').textContent=money(Number($('max-price').value));
  doc.querySelectorAll('[data-destination]').forEach(b=>{const selected=b.dataset.destination===$('destination').value;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});
 }
 function reset(){ $('destination').value='all';$('hotel-query').value='';$('max-price').value='6000';$('guests').value='2';$('sort').value='recommended';doc.querySelectorAll('.filters input[type=checkbox]').forEach(c=>c.checked=false);savedOnly=false;$('saved-toggle').setAttribute('aria-pressed','false');$('search-error').textContent='';render();}
 $('reset-filters').addEventListener('click',reset);$('empty-reset').addEventListener('click',reset);
 ['sort','destination','guests','high-rating','free-cancel'].forEach(id=>$(id).addEventListener('change',render));
 ['hotel-query','max-price'].forEach(id=>$(id).addEventListener('input',render));
 doc.querySelectorAll('input[name=amenity]').forEach(c=>c.addEventListener('change',render));
 $('saved-toggle').addEventListener('click',()=>{savedOnly=!savedOnly;$('saved-toggle').setAttribute('aria-pressed',String(savedOnly));render();$('stays').scrollIntoView({behavior:'smooth'});});
 doc.querySelectorAll('[data-destination]').forEach(b=>b.addEventListener('click',()=>{$('destination').value=b.dataset.destination;render();$('stays').scrollIntoView({behavior:'smooth'});}));
 $('checkin').addEventListener('change',()=>{$('checkout').min=addDays($('checkin').value,1);if($('checkout').value<=$('checkin').value)$('checkout').value=addDays($('checkin').value,2);});
 $('search-form').addEventListener('submit',e=>{e.preventDefault();const s=searchValues();if(!validDates(s.checkin,s.checkout)||!integerInRange(s.guests,1,4)){$('search-error').textContent=DATE_ERROR;$('checkin').focus();return;} $('search-error').textContent='';render();$('stays').scrollIntoView({behavior:'smooth'});$('results').focus({preventScroll:true});});
 function showDetails(h,trigger){
  const content=$('hotel-detail');content.replaceChildren();const photo=image(h,'detail-photo');photo.loading='eager';
  const title=el('h2',h.name);title.id='detail-title';const heading=append(el('div','','detail-heading'),append(el('div'),title,el('p',`${h.location} · ${h.area}`)),rating(h));
  const about=append(el('section','','detail-section'),el('h3','عن المكان'),el('p',h.description),tags(h,true));
  const roomSection=append(el('section','','detail-section'),el('h3','اختر مساحة تشبه رحلتك'),el('p','الأسعار أدناه لليلة الواحدة. الإجمالي يظهر في خطوة المراجعة.'));
  for(const room of h.rooms){const info=append(el('div'),el('h4',room.name),el('p',room.description),el('p',`حتى ${room.capacity} ضيوف · ${h.cancel?'إلغاء مجاني وفق السياسة أدناه':'سعر غير قابل للاسترداد'}`));const book=button('اختيار الغرفة','btn btn-primary',()=>startBooking(h,room,trigger));if(Number($('guests').value)>room.capacity){book.disabled=true;book.textContent='لا تكفي عدد الضيوف';}roomSection.append(append(el('div','','room-option'),info,append(el('div'),priceBlock(h.price+room.surcharge),book)));}
  const policies=append(el('section','','detail-section'),el('h3','قبل أن تختار'),el('p','الوصول من 3 مساءً · المغادرة حتى 12 ظهرًا. لا تشمل الأسعار الانتقالات أو الأنشطة الإضافية.'),el('p',h.cancel?'سياسة تجريبية: إلغاء مجاني حتى 48 ساعة قبل الوصول. بعد ذلك تُحتسب قيمة أول ليلة.':'سياسة تجريبية: السعر غير قابل للاسترداد بعد تأكيد الحجز في نظام حقيقي.'));
  const rev=h.review;const review=append(el('section','','detail-section'),el('h3','من دفتر الضيوف'),el('p','رأي مكتوب لأغراض العرض، وليس تقييمًا موثّقًا.','detail-demo'));
  review.append(append(el('div','','review'),append(el('div','','review-head'),el('strong',rev.name),el('span',`${rev.score} / 10`)),el('blockquote',rev.text),el('small',`${rev.date} · مثال توضيحي`)));
  append(content,photo,heading,about,roomSection,policies,review,el('p','هذا فندق توضيحي. الصور تعبر عن الأجواء، ولا تثبت موقعًا أو مرافق أو توافرًا حقيقيًا.','detail-demo'));open($('hotel-dialog'),trigger);
 }
 function steps(current){const list=el('ol','','booking-steps');['بيانات الإقامة','مراجعة التفاصيل','انتهاء التجربة'].forEach((t,i)=>{const li=el('li',t,i<=current?'current':'');if(i===current)li.setAttribute('aria-current','step');list.append(li);});return list;}
 function startBooking(h,room,trigger){
  const s=searchValues();if(!validDates(s.checkin,s.checkout)){$('hotel-dialog').close();$('search-error').textContent=DATE_ERROR;$('checkin').focus();return;}
  bookingHotel=h;bookingInput={name:'',email:'',checkin:s.checkin,checkout:s.checkout,guests:s.guests,roomId:room.id,consent:false};$('hotel-dialog').close();renderBookingForm();open($('booking-dialog'),trigger);
 }
 function makeField(form,id,labelText,type,value,options={}){
  const wrap=el('div','',options.full?'full-width':'');const label=el('label',labelText);label.htmlFor=id;const input=el('input','','form-control');input.id=id;input.name=id;input.type=type;input.value=value;input.required=true;
  for(const [key,val]of Object.entries(options)){if(key!=='full')input.setAttribute(key,String(val));}
  const error=el('p','','field-error');error.id=`${id}-error`;input.setAttribute('aria-describedby',error.id);append(wrap,label,input,error);form.append(wrap);return input;
 }
 function renderBookingForm(){
  const content=$('booking-content');content.replaceChildren();const title=el('h2','رحلتك، بتفاصيلها');title.id='booking-title';append(content,title,el('p',`${bookingHotel.name} · ${bookingHotel.rooms.find(r=>r.id===bookingInput.roomId).name}`),steps(0),el('p','يمكنك استخدام اسم وبريد تجريبيين. تبقى المدخلات في ذاكرة الصفحة فقط، ولا تُرسل أو تُحفظ.','booking-note'));
  const form=el('form','','booking-form');form.noValidate=true;
  const name=makeField(form,'guest-name','اسم الضيف','text',bookingInput.name,{maxlength:80,autocomplete:'off'});
  const email=makeField(form,'guest-email','البريد الإلكتروني','email',bookingInput.email,{maxlength:254,autocomplete:'off',dir:'ltr'});
  const checkin=makeField(form,'booking-checkin','تاريخ الوصول','date',bookingInput.checkin,{min:localDate()});
  const checkout=makeField(form,'booking-checkout','تاريخ المغادرة','date',bookingInput.checkout,{min:addDays(bookingInput.checkin,1)});
  checkin.addEventListener('change',()=>checkout.min=addDays(checkin.value,1));
  const guests=makeField(form,'booking-guests','عدد الضيوف','number',bookingInput.guests,{min:1,max:bookingHotel.rooms.find(r=>r.id===bookingInput.roomId).capacity,step:1});
  const consentWrap=el('div','','full-width');const consentLabel=el('label','','check-option');const consent=el('input');consent.type='checkbox';consent.checked=bookingInput.consent;consent.id='booking-consent';consent.required=true;consent.setAttribute('aria-describedby','consent-error');append(consentLabel,consent,el('span','أفهم أن هذا حجز تجريبي لا يحجز غرفة ولا يرسل تأكيدًا للفندق.'));const consentError=el('p','','field-error');consentError.id='consent-error';append(consentWrap,consentLabel,consentError);form.append(consentWrap);
  const general=el('p','','field-error full-width');general.setAttribute('role','alert');form.append(general);
  const submit=el('button','مراجعة تفاصيل الإقامة','btn btn-primary');submit.type='submit';form.append(append(el('div','','full-width booking-actions'),submit));
  form.addEventListener('submit',e=>{e.preventDefault();bookingInput={...bookingInput,name:name.value.trim(),email:email.value.trim(),checkin:checkin.value,checkout:checkout.value,guests:guests.value,consent:consent.checked};const errors=validateBooking(bookingInput,bookingHotel);const mapping={name,email,dates:checkin,guests,consent};form.querySelectorAll('.field-error').forEach(p=>p.textContent='');form.querySelectorAll('[aria-invalid]').forEach(i=>i.removeAttribute('aria-invalid'));let first=null;for(const [key,message]of Object.entries(errors)){const input=mapping[key];if(input){input.setAttribute('aria-invalid','true');$(input.getAttribute('aria-describedby')).textContent=message;first??=input;}else general.textContent=message;}if(Object.keys(errors).length){general.textContent='راجع الحقول الموضحة وأعد المحاولة.';first?.focus();return;}renderReview();});
  content.append(form);
 }
 function summaryRow(label,value,total=false){return append(el('div','',`summary-row${total?' summary-total':''}`),el('span',label),el('strong',value));}
 function renderReview(){
  let quote;try{quote=quoteBooking(bookingHotel,bookingInput.roomId,bookingInput.checkin,bookingInput.checkout,bookingInput.guests);}catch{renderBookingForm();return;}
  const content=$('booking-content');content.replaceChildren();const title=el('h2','كل شيء واضح قبل أن تكمل');title.id='booking-title';append(content,title,steps(1));
  const summary=el('div','','booking-summary');append(summary,summaryRow('الإقامة',bookingHotel.name),summaryRow('الغرفة',quote.room.name),summaryRow('الوصول والمغادرة',`${bookingInput.checkin} ← ${bookingInput.checkout}`),summaryRow('عدد الضيوف',bookingInput.guests),summaryRow('اسم الضيف',bookingInput.name),summaryRow('البريد الإلكتروني',bookingInput.email),summaryRow(`${quote.nights} ليالٍ × ${money(quote.nightly)} ج.م`,`${money(quote.subtotal)} ج.م`),summaryRow('الضرائب والرسوم التوضيحية','مشمولة'),summaryRow('إجمالي التجربة',`${money(quote.total)} ج.م`,true));
  const policy=el('p',bookingHotel.cancel?'سياسة تجريبية: إلغاء مجاني حتى 48 ساعة قبل الوصول، وبعدها قيمة أول ليلة.':'سياسة تجريبية: هذه الغرفة بسعر غير قابل للاسترداد.','booking-note');
  const confirm=button('إنهاء تجربة الحجز','btn btn-primary',()=>{const errors=validateBooking(bookingInput,bookingHotel);if(Object.keys(errors).length){renderBookingForm();return;}renderConfirmation(quote);});
  append(content,summary,policy,el('p','لن يتم خصم أي مبلغ أو إرسال أي بيانات. لا تتوفر خدمة حجز حقيقية.','booking-note'),append(el('div','','booking-actions'),button('تعديل البيانات','btn btn-outline-primary',()=>{renderBookingForm();$('guest-name').focus();}),confirm));confirm.focus();
 }
 function renderConfirmation(quote){
  const content=$('booking-content');content.replaceChildren();const wrap=el('div','','confirmation');const title=el('h2','اكتملت التجربة. والرحلة تنتظر!');title.id='booking-title';append(wrap,el('div','✓','confirmation-icon'),title,el('p','هذا ملخص توضيحي فقط. لم تُحجز غرفة، ولم تُرسل بياناتك إلى أي فندق أو بريد إلكتروني.'),el('strong',`${bookingHotel.name} · ${quote.nights} ليالٍ · ${money(quote.total)} ج.م`));const demoCode=el('span','DEMO — NO RESERVATION','confirmation-code');append(wrap,demoCode,button('العودة لاكتشاف الإقامات','btn btn-primary',()=>{close($('booking-dialog'));bookingInput=null;bookingHotel=null;}));append(content,steps(2),wrap);wrap.querySelector('button').focus();
 }
 // Clear personal data and detached form nodes on every exit, including Escape.
 $('booking-dialog').addEventListener('close',()=>{bookingInput=null;bookingHotel=null;$('booking-content').replaceChildren();});
 render();return {render,reset};
}
if(typeof document!=='undefined')initApp(document,window);
