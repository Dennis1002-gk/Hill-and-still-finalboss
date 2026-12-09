/* Plain-language presentation for the free Discover UI; no ranking changes. */
(function(global){
  'use strict';
  function describe(stats,items,{genre='thể loại đã chọn',goal='mục tiêu của bạn',anyGenre=false,allowRelated=false,allowLow=false,exhausted=false,hasFresh=true}={}){
    const n=items.length,other=items.filter(x=>!x.discovery.exact).length,low=items.filter(x=>!x.discovery.quality).length;
    const strict=stats.exactHigherConfidence,exact=stats.exactCandidates;
    const otherCount=stats.goalCandidates-exact;
    const exactLow=exact-strict;
    const otherLow=stats.lowerConfidence-exactLow;
    const otherHigh=otherCount-otherLow;
    const remaining=n<5||exhausted;
    const showRelated=!anyGenre&&(allowRelated||(remaining&&otherCount>0));
    const showLow=allowLow||(remaining&&stats.lowerConfidence>0&&(anyGenre||exactLow>0||otherLow>0&&otherCount>0));
    let title,body;
    if(exhausted&&!n){
      title='Bạn đã xem hết gợi ý theo lựa chọn này';
      body='Bạn có thể thay đổi lựa chọn bên dưới hoặc xem lại các bài đã xuất hiện.';
    }else if(!n){
      title='Chưa tìm được bài phù hợp';
      if(!stats.goalCandidates)body='Kho nhạc hiện chưa có bài đáp ứng bộ lọc cho mục tiêu '+goal+'. Bạn có thể đổi mục tiêu hoặc tự chọn nhạc trong thư viện.';
      else if(!anyGenre&&!exact&&!allowRelated)body='Hiện chưa có bài '+genre+' đáp ứng bộ lọc cho mục tiêu '+goal+'.';
      else if(!allowLow&&!strict)body='Có bài gần với yêu cầu của bạn, nhưng thông tin cảm xúc của các bài này chưa đủ tin cậy.';
      else body='Không còn bài mới đáp ứng các lựa chọn hiện tại. Bạn có thể xem lại danh sách hoặc đổi lựa chọn.';
    }else{
      title=other||low?'Gợi ý tham khảo dành cho bạn':n===5?'5 bài hát dành cho bạn':n+' bài hát dành cho bạn';
      body=other||low?'Danh sách đã được mở rộng theo lựa chọn của bạn. '+(other?'Có '+other+' bài ngoài thể loại bạn chọn. ':'')+(low?'Có '+low+' bài chưa đủ dữ liệu để đánh giá chắc chắn.':''):'Các bài này khớp yêu cầu theo dữ liệu hiện có. Bạn hãy chọn bài mình muốn nghe.';
      if(n<5)body+=' Hiện có '+n+' bài trong lượt này; hệ thống không tự thêm bài cho đủ 5.';
      if(exhausted)body+=' Bạn đã xem hết bài mới theo bộ lọc hiện tại.';
    }
    let guidance='';
    if(remaining){
      if(!allowRelated&&!allowLow&&showRelated&&showLow&&strict===0&&exactLow===0&&otherHigh===0&&otherLow>0)guidance='Để xem gợi ý thay thế, cần chọn cả hai tùy chọn bên dưới: thể loại khác và bài chưa đủ dữ liệu.';
      else if(!allowRelated&&!allowLow&&showRelated&&otherHigh===0&&otherLow>0&&exactLow===0)guidance='Những bài thuộc thể loại khác hiện cũng chưa đủ dữ liệu; cần cho phép cả hai nếu muốn xem.';
      else if(!allowRelated&&allowLow&&showRelated&&otherCount>0)guidance='Bạn có thể bật thêm thể loại khác để xem gợi ý thay thế.';
      else if(allowRelated&&!allowLow&&showLow&&stats.lowerConfidence>0)guidance='Bạn có thể bật bài tham khảo để xem thêm bài chưa đủ dữ liệu.';
      else if(!allowLow&&showLow&&exactLow>0)guidance='Bật bài tham khảo để xem thêm bài đúng thể loại nhưng còn thiếu dữ liệu.';
    }
    return {title,body:body.trim(),guidance,showRelated,showLow,showRestart:exhausted||(!n&&stats.eligible>0),showRefresh:!!n&&hasFresh,other,low};
  }
  function trackLabel(item){
    const parts=[];
    if(!item.discovery.exact)parts.push('Ngoài thể loại đã chọn');
    if(item.discovery.incomplete)parts.push('Thiếu dữ liệu sắc thái cảm xúc');
    else if(!item.discovery.quality)parts.push('Chưa đủ dữ liệu');
    return parts.length?parts.join(' · '):'Khớp bộ lọc theo dữ liệu hiện có';
  }
  function cleanFavorites(value){
    if(!Array.isArray(value))return [];
    const seen=new Set(),out=[];
    for(const row of value){
      if(!row||typeof row.id!=='string'||!row.id.trim()||seen.has(row.id)||typeof row.title!=='string'||typeof row.artist!=='string')continue;
      seen.add(row.id);out.push(row);
    }
    return out;
  }
  function changeFavorites(list,song,remove=false){
    const clean=cleanFavorites(list);
    if(remove)return clean.filter(r=>r.id!==song.id);
    return cleanFavorites([song,...clean.filter(r=>r.id!==song.id)]);
  }
  global.HSDiscoveryUI=Object.freeze({describe,trackLabel,cleanFavorites,changeFavorites});
})(typeof window!=='undefined'?window:globalThis);
