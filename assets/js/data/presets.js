/* ============================================================
   典型横断面预设
   每个预设是一套完整的输入参数，可直接套用再微调
   ============================================================ */
(function (root) {
  'use strict';
  var CE = root.CE;

  var P = [];

  P.push({
    id: 'hx-4-120', name: '高速公路 · 双向四车道', system: 'hw', level: '高速公路', speed: 120,
    desc: '整体式路基 26.0 m，中央分隔带 2.0 m，硬路肩 3.0 m',
    input: {
      lanes: 4, laneW: 3.75, curbIn: 0.75, curbOut: 0, median: 2.0,
      shoulder: 3.0, soilShoulder: 0.75, ditch: 1.8, slopeM: 1.5,
      slopeLane: 2, slopeShoulder: 3, redLine: 0
    }
  });

  P.push({
    id: 'hx-6-100', name: '高速公路 · 双向六车道', system: 'hw', level: '高速公路', speed: 100,
    desc: '中央分隔带 3.0 m，路基 34.5 m',
    input: {
      lanes: 6, laneW: 3.75, curbIn: 0.75, curbOut: 0, median: 3.0,
      shoulder: 3.0, soilShoulder: 0.75, ditch: 1.8, slopeM: 1.5,
      slopeLane: 2, slopeShoulder: 3, redLine: 0
    }
  });

  P.push({
    id: 'hy-4-100', name: '一级公路 · 双向四车道', system: 'hw', level: '一级公路', speed: 100,
    desc: '路基 24.5 m，硬路肩 2.5 m',
    input: {
      lanes: 4, laneW: 3.75, curbIn: 0.75, curbOut: 0, median: 1.5,
      shoulder: 2.5, soilShoulder: 0.75, ditch: 1.8, slopeM: 1.5,
      slopeLane: 2, slopeShoulder: 3, redLine: 0
    }
  });

  P.push({
    id: 'he-2-80', name: '二级公路 · 双向两车道', system: 'hw', level: '二级公路', speed: 80,
    desc: '路基 12.0 m，无中央分隔带（双黄线）',
    input: {
      lanes: 2, laneW: 3.75, curbIn: 0, curbOut: 0, median: 0,
      shoulder: 1.5, soilShoulder: 0.75, ditch: 1.8, slopeM: 1.5,
      slopeLane: 2, slopeShoulder: 3, redLine: 0
    }
  });

  P.push({
    id: 'uz-6-60', name: '城市主干路 · 六车道三幅', system: 'ur', level: '主干路', speed: 60,
    desc: '红线 40 m，两侧带 1.5 m，非机动车道 3.0 m',
    input: {
      form: '三幅', lanes: 6, laneType: 'mixed', laneW: 3.5,
      curbIn: 0.25, curbOut: 0.25, median: 2.0, sideMedian: 1.5,
      bike: 3.0, sidewalk: 3.5, verge: 0, facility: 0,
      shoulder: 0, soilShoulder: 0, emergency: 0, ditch: 0, slopeM: 0,
      redLine: 40
    }
  });

  P.push({
    id: 'uz-4-50', name: '城市主干路 · 四车道四幅', system: 'ur', level: '主干路', speed: 50,
    desc: '红线 50 m，四幅路，绿化带 + 设施带 + 人行道',
    input: {
      form: '四幅', lanes: 4, laneType: 'mixed', laneW: 3.5,
      curbIn: 0.25, curbOut: 0.25, median: 3.0, sideMedian: 2.0,
      bike: 3.5, sidewalk: 4.0, verge: 2.0, facility: 1.0,
      shoulder: 0, soilShoulder: 0, emergency: 0, ditch: 0, slopeM: 0,
      redLine: 50
    }
  });

  P.push({
    id: 'uc-4-40', name: '城市次干路 · 四车道两幅', system: 'ur', level: '次干路', speed: 40,
    desc: '红线 40 m，机非混行分离，人行道 3.5 m',
    input: {
      form: '两幅', lanes: 4, laneType: 'mixed', laneW: 3.5,
      curbIn: 0.25, curbOut: 0.25, median: 2.0, sideMedian: 0,
      bike: 3.0, sidewalk: 3.5, verge: 0, facility: 0,
      shoulder: 0, soilShoulder: 0, emergency: 0, ditch: 0, slopeM: 0,
      redLine: 40
    }
  });

  P.push({
    id: 'ub-2-30', name: '城市支路 · 双向两车道', system: 'ur', level: '支路', speed: 30,
    desc: '红线 20 m，单幅路，机非混行',
    input: {
      form: '单幅', lanes: 2, laneType: 'mixed', laneW: 3.25,
      curbIn: 0.25, curbOut: 0.25, median: 0, sideMedian: 0,
      bike: 2.5, sidewalk: 2.5, verge: 0, facility: 0,
      shoulder: 0, soilShoulder: 0, emergency: 0, ditch: 0, slopeM: 0,
      redLine: 20
    }
  });

  CE.PRESETS = P;
})(window);
