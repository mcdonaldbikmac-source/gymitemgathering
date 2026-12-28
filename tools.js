;(()=>{
  const tools={
    pad:{
      title:'운동화를 넣고 몇 cm 남았나요?',
      fields:[['가방 안쪽에 남은 길이 (cm)',42,0,999.9,0.1]],
      result(length){
        const gap=(Math.round(length*10)-400)/10
        if(!gap)return '패드 길이와 같은 40cm예요. 곧게 놓으면 여유가 없어요.'
        return gap>0?'40cm 패드를 곧게 놓으면 길이는 '+gap+'cm 남아요.':
          '40cm 패드를 곧게 놓기엔 '+Math.abs(gap)+'cm 부족해요.'
      },
      note:'표기 길이만 비교해요. 지퍼가 열리는 폭과 운동화 옆 공간도 확인하세요.'
    },
    shaker:{
      title:'물병 아래에 몇 통을 달까요?',
      fields:[['물과 가루를 따로 담나요?', ['따로 담아요','분리할 필요 없어요']],['나눠 담을 분량 (회)',1,0,99]],
      result(separate,n){
        if(!separate||!n)return '추가 수납통 0개. 가루를 따로 담지 않으면 물병만 챙겨도 돼요.'
        if(n>2)return '수납통 '+n+'개가 필요해요. 기본 두 통 외에 '+(n-2)+'회분은 지퍼백 등으로 따로 챙겨요.'
        return n===1?'수납통 1개만 챙기고 나머지 한 통은 집에 두세요.':'수납통 2개에 한 번 먹을 양씩 나눠요.'
      },
      note:'한 통에 한 번 먹을 양을 담는 가정이에요. 실제로 들어가는 양은 통마다 확인하세요.'
    },
    collar:{
      title:'원판을 바꿀 때 마구리를 몇 번 만질까요?',
      fields:[['바벨 양쪽 원판을 함께 바꾼 횟수',3,0,999]],
      result(n){
        return '양쪽 합계 '+(4*n)+'번이에요. 마구리를 '+(2*n)+'번 빼고 '+(2*n)+'번 다시 끼워요.'
      },
      note:'첫 장착과 마지막 정리는 뺐어요. 스프링과 락조는 횟수가 같고 손을 쓰는 방식이 달라요.'
    },
    rice:{
      title:'한 봉지로 몇 주 먹을까요?',
      fields:[['한 번에 쓸 가루 (g)',50,1,865],['일주일에 먹을 횟수',3,1,99]],
      result(g,n){
        const count=Math.floor(865/g),weeks=Math.floor(count/n),rest=count%n
        const period=weeks ? weeks+'주'+(rest?'에 '+rest+'회 더':'') : '한 주 안에 '+rest+'회'
        return '판매처 표기 865g 기준 총 '+count+'회분 · 남는 가루 '+(865%g)+'g. 주 '+n+'회라면 '+period+' 먹을 수 있어요.'
      },
      note:'입력값은 계산 예시예요. 제조사 영양표의 37g × 25회는 925g으로 판매처 표기와 60g 차이가 나요. 실제 배송 중량은 판매자에게 확인하세요.'
    }
  }
  function add(parent,tag,text){
    const el=document.createElement(tag)
    if(text!==undefined)el.textContent=text
    parent.append(el)
    return el
  }
  function init(box){
    const key=box.dataset.tool
    if(!Object.hasOwn(tools,key)||box.querySelector('fieldset'))return
    box.replaceChildren()
    const tool=tools[key],group=add(box,'fieldset')
    add(group,'legend',tool.title)
    const row=add(group,'div')
    const controls=tool.fields.map(([name,value,min,max,step=1])=>{
      const label=add(row,'label',name)
      if(Array.isArray(value)){
        const select=add(label,'select')
        for(const text of value)add(select,'option',text)
        return select
      }
      return Object.assign(add(label,'input'),{
        type:'number',min,max,step,value,required:true,inputMode:step===1?'numeric':'decimal'
      })
    })
    const output=add(group,'output')
    output.setAttribute('aria-live','polite')
    output.setAttribute('aria-atomic','true')
    add(group,'small',tool.note)
    function update(){
      if(key==='shaker')controls[1].disabled=controls[0].selectedIndex!==0
      const values=[]
      let error=''
      for(const [i,field] of controls.entries()){
        const [name,initial,min,max,step=1]=tool.fields[i]
        if(Array.isArray(initial)){
          values.push(field.selectedIndex===0)
          continue
        }
        const n=field.valueAsNumber
        const invalid=!field.disabled&&(!Number.isFinite(n)||n<min||n>max||field.validity.stepMismatch)
        field.setAttribute('aria-invalid',String(invalid))
        if(invalid&&!error)error=name+' 항목에 '+min+'부터 '+max+'까지 '+(step===1?'정수로':'소수 첫째 자리까지')+' 입력해 주세요.'
        values.push(field.disabled?0:n)
      }
      const text=error||tool.result(...values)
      if(output.textContent!==text)output.textContent=text
    }
    group.addEventListener('input',update)
    group.addEventListener('change',update)
    update()
  }
  window.initGearTools=main=>main.querySelectorAll('.decision-tools[data-tool]').forEach(init)
})()
