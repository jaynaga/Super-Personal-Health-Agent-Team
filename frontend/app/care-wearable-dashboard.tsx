'use client';

import { useMemo, useState } from 'react';
import { Activity, ArrowUpRight, ChevronLeft, ChevronRight, FileText, Footprints, MapPin, MessageCircle, Moon, ShieldCheck, Watch } from 'lucide-react';
import type { Source } from './care-api';
import { contextAt, dailyReadings, dayLabel, metrics, readingLabel, readingSegments, sourceDay, wearableAlerts, wearableReadings, windowDays, type Metric } from './care-wearables';
import s from './care-workspace.module.css';

const icons = { sleep_duration: Moon, step_count: Footprints, resting_heart_rate: Activity };
type Props = { sources: Source[]; name: string; profile: string; onSource: (id: string) => void; onRecords: () => void; onChat: () => void };

export default function WearableDashboard({ sources, name, profile, onSource, onRecords, onChat }: Props) {
  const readings = useMemo(() => wearableReadings(sources), [sources]);
  const alerts = useMemo(() => wearableAlerts(sources), [sources]);
  const devices = [...new Map([...readings.map(reading => reading.source), ...alerts].map(source =>
    [source.payload.device_id!, { id: source.payload.device_id!, name: source.source_name }])).values()];
  const [deviceId, setDevice] = useState('');
  const [metricId, setMetric] = useState<Metric>('sleep_duration');
  const [range, setRange] = useState(14);
  const [chosenDay, setDay] = useState('');
  const [chosenSource, setSource] = useState('');
  const device = devices.find(item => item.id === deviceId) || devices[0];
  const available = (Object.keys(metrics) as Metric[]).filter(metric => readings.some(reading => reading.device === device?.id && reading.metric === metric));
  const metric = available.includes(metricId) ? metricId : available[0];
  const deviceReadings = readings.filter(reading => reading.device === device?.id);
  const lastDay = deviceReadings.at(-1)?.day;
  const days = lastDay ? windowDays(lastDay, range) : [];
  const selectedDay = days.includes(chosenDay) ? chosenDay : lastDay || '';
  const series = metric && device ? dailyReadings(readings, device.id, metric, days) : [];
  const selectedReading = series.find(reading => reading.day === selectedDay);
  const emr = selectedDay ? contextAt(sources, selectedDay, 'ehr') : undefined;
  const plan = selectedDay ? contextAt(sources.filter(source => source.event_type === 'care_plan'), selectedDay, 'ehr') : undefined;
  const report = selectedDay ? contextAt(sources, selectedDay, 'patient') : undefined;
  const clickedSource = sources.find(source => source.id === chosenSource && sourceDay(source) === selectedDay);
  const context = [...new Map([plan, emr, report].filter((source): source is Source => Boolean(source) && source?.id !== clickedSource?.id).map(source => [source.id, source])).values()];
  const markers = sources.filter(source => ['ehr', 'patient'].includes(source.source_type) && days.includes(sourceDay(source)));
  const ceiling = metric ? Math.max(metrics[metric].step, Math.ceil(Math.max(...series.map(reading => reading.value), 0) / metrics[metric].step) * metrics[metric].step) : 1;
  const x = (day: string) => 4 + (days.indexOf(day) / Math.max(days.length - 1, 1)) * 92;
  const y = (value: number) => 90 - value / ceiling * 80;
  const selectDay = (day: string, source = '') => { setDay(day); setSource(source); };
  const index = days.indexOf(selectedDay);
  const sourceLink = (source: Source, label = 'Read original source') => <button type="button" className={s.source} onClick={() => onSource(source.id)}><FileText size={13}/>{label}<ArrowUpRight size={12}/></button>;

  return <section className={s.wearables} aria-label={`${name}’s wearable and medical record dashboard`}>
    <div className={s.wearableHeading}>
      <div><div className={s.eyebrow}>THE EVERYDAY + THE CLINICAL</div><h2>{name}’s connected picture</h2><p>Wearable patterns, medical records and family observations. One timeline.</p></div>
      <span className={s.tag}><ShieldCheck size={13}/> Synthetic data</span>
    </div>
    {!device ? <div className={s.wearableEmpty}><Watch size={32}/><div><h3>No wearable readings for {name} yet</h3><p>Clinical records stay available. Device readings will appear when they are added to the care service.</p><button type="button" className={s.source} onClick={onRecords}>Explore health records <ArrowUpRight size={13}/></button></div></div> : <>
      <div className={s.deviceStrip}>
        <span className={s.watchIcon}><Watch size={27}/></span>
        <div><strong>{device.name}</strong><small>{profile === 'grace' ? 'Sleep, movement & caregiver safety · care support, not Alzheimer’s treatment' : 'Source-backed wearable observations · simulated data'}</small></div>
        {devices.length > 1 && <label>Device<select aria-label="Wearable device" value={device.id} onChange={event => { setDevice(event.target.value); setDay(''); setSource(''); }}>{devices.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
        <span className={s.tag}>Demo device</span>
      </div>
      {available.length > 0 && <>
        <div className={s.metricTabs} role="group" aria-label="Wearable metric">
          {available.map(key => {
            const value = deviceReadings.filter(reading => reading.metric === key).at(-1)!, Icon = icons[key];
            return <button type="button" key={key} aria-pressed={metric === key} onClick={() => { setMetric(key); setSource(''); }}><span><Icon size={17}/>{metrics[key].label}</span><strong>{value.value.toLocaleString('en-US', { maximumFractionDigits: metrics[key].digits })}<small>{metrics[key].unit}</small></strong><small>Latest · {dayLabel(value.day)}</small></button>;
          })}
        </div>
        <div className={s.trendLayout}>
          <div className={s.trendChart}>
            <div className={s.chartHeading}><div><h3>{metrics[metric].description}</h3><small>Latest stored reading per day · Eastern time</small></div><div className={s.rangeTabs} role="group" aria-label="Trend date range">{[7, 14, 30].map(length => <button type="button" key={length} aria-pressed={range === length} onClick={() => { setRange(length); setSource(''); }}>{length} days</button>)}</div></div>
            <div className={s.chartLegend}><span><i/>Watch reading</span><span><FileText size={12}/>EMR record</span><span><MessageCircle size={12}/>Family report</span></div>
            <div className={s.plotWrap}>
              <div className={s.plotScale} aria-hidden="true"><span>{ceiling.toLocaleString()}</span><span>{(ceiling / 2).toLocaleString()}</span><span>0</span></div>
              <div className={s.plot} aria-label={`${metrics[metric].description} in ${metrics[metric].unit}. Choose a reading or a record marker to explore its context.`}>
                <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
                  {[20, 100, 180].map(level => <line key={level} x1="0" x2="1000" y1={level} y2={level} stroke="#e5e9e2" strokeDasharray="4 5"/>)}
                  <line x1={x(selectedDay) * 10} x2={x(selectedDay) * 10} y1="0" y2="200" stroke="#96a68c" strokeDasharray="4 4"/>
                  {readingSegments(series).filter(segment => segment.length > 1).map(segment => <polyline key={segment[0].source.id} points={segment.map(reading => `${x(reading.day) * 10},${y(reading.value) * 2}`).join(' ')} fill="none" stroke="#365b46" strokeWidth="3" vectorEffect="non-scaling-stroke"/>)}
                </svg>
                {series.map(reading => <button type="button" key={reading.source.id} className={s.plotPoint} style={{ left: `${x(reading.day)}%`, top: `${y(reading.value)}%` }} aria-pressed={selectedDay === reading.day} aria-label={`${dayLabel(reading.day)}: ${readingLabel(reading)} from ${reading.source.source_name}`} title={`${dayLabel(reading.day)} · ${readingLabel(reading)}`} onClick={() => selectDay(reading.day)}/>)}
                {!series.length && <p className={s.plotMissing}>No readings in this window.</p>}
              </div>
              <div className={s.recordLanes}>
                <span className={s.laneLabel}>EMR</span><span className={s.laneLabel}>Family</span>
                {markers.map(source => <button type="button" className={source.source_type === 'ehr' ? s.emrMarker : s.reportMarker} key={source.id} style={{ left: `${x(sourceDay(source))}%`, top: source.source_type === 'ehr' ? 0 : 29 }} aria-pressed={clickedSource?.id === source.id} aria-label={`${source.source_type === 'ehr' ? 'EMR record' : 'Family report'}, ${dayLabel(sourceDay(source))}: ${source.source_name}`} title={`${dayLabel(sourceDay(source))}: ${source.payload.text}`} onClick={() => selectDay(sourceDay(source), source.id)}>{source.source_type === 'ehr' ? <FileText size={12}/> : <MessageCircle size={12}/>}</button>)}
              </div>
              <div className={s.plotDates} aria-hidden="true">{[0, Math.round((days.length - 1) / 3), Math.round((days.length - 1) * 2 / 3), days.length - 1].map(dayIndex => <span key={dayIndex} style={{ left: `${x(days[dayIndex])}%` }}>{dayLabel(days[dayIndex])}</span>)}</div>
            </div>
            <div className={s.dayControl}><button type="button" className={s.secondary} disabled={index <= 0} aria-label="Previous day" onClick={() => selectDay(days[index - 1])}><ChevronLeft size={16}/></button><label>Explore a day<select aria-label="Explore a day" value={selectedDay} onChange={event => selectDay(event.target.value)}>{days.map(day => <option key={day} value={day}>{dayLabel(day)}</option>)}</select></label><button type="button" className={s.secondary} disabled={index >= days.length - 1} aria-label="Next day" onClick={() => selectDay(days[index + 1])}><ChevronRight size={16}/></button></div>
            <small className={s.chartNote}>Gaps mean no reading—not zero. Nearby records add context, not cause and effect.</small>
            <details className={s.dataTable}><summary>View chart data & original sources ({series.length})</summary><table><caption>{metrics[metric].description} · {device.name}</caption><thead><tr><th>Date</th><th>Reading</th><th>Source</th></tr></thead><tbody>{series.map(reading => <tr key={reading.source.id}><td>{dayLabel(reading.day)}</td><td>{readingLabel(reading)}</td><td>{sourceLink(reading.source, 'Open')}</td></tr>)}</tbody></table></details>
          </div>
          <aside className={s.linkedContext} aria-live="polite" aria-label="Linked medical context">
            <div className={s.eyebrow}>CONNECTED CONTEXT · {dayLabel(selectedDay)}</div>
            <div className={s.selectedReading}><span>{metrics[metric].description}</span><strong>{selectedReading ? readingLabel(selectedReading) : 'Not recorded'}</strong>{selectedReading ? sourceLink(selectedReading.source, 'Open watch reading') : <small>No {metrics[metric].label.toLowerCase()} reading stored for this day.</small>}</div>
            {clickedSource && <div className={s.contextRecord}><span className={s.tag}>Selected {clickedSource.source_type === 'ehr' ? 'EMR record' : 'family report'}</span><p>{clickedSource.payload.text}</p>{sourceLink(clickedSource)}</div>}
            {context.map(source => <div key={source.id} className={s.contextRecord}><small>{source.source_type === 'ehr' ? 'Latest EMR on or before this day' : 'Latest family report on or before this day'} · {dayLabel(sourceDay(source))}</small><h3>{source.source_name}</h3><p>{source.payload.text}</p>{sourceLink(source, source.source_type === 'ehr' ? 'Open EMR record' : 'Open family report')}</div>)}
            {!clickedSource && !context.length && <p>No earlier clinical or family records in this snapshot.</p>}
          </aside>
        </div>
      </>}
      {!available.length && <p className={s.empty}>No supported numeric readings for this device. Its original records and alert examples remain available.</p>}
      {alerts.filter(source => source.payload.device_id === device.id).length > 0 && <div className={s.watchAlerts}><div><h3>Caregiver safety check-ins</h3><small>Simulated examples only. No live monitoring, notifications or emergency dispatch.</small></div>{alerts.filter(source => source.payload.device_id === device.id).map(source => <article key={source.id}><span className={s.alertIcon}>{source.payload.observation_type === 'fall_event' ? <Activity size={18}/> : <MapPin size={18}/>}</span><div><strong>{source.payload.observation_type === 'fall_event' ? 'Fall-like movement' : 'Safe-zone boundary crossed'}</strong><small>{dayLabel(sourceDay(source))} · Unverified demo signal</small><p>{source.payload.observation_type === 'fall_event' ? 'A fall is not confirmed. This example needs a caregiver check-in.' : 'Not a confirmed wandering event. This example needs a caregiver check-in.'}</p>{sourceLink(source, 'Review alert source')}</div></article>)}</div>}
      <div className={s.wearableFooter}><p>{profile === 'grace' ? 'A watch can help the family notice changes in sleep and daily movement alongside Grace’s care plan. It does not diagnose, prevent or treat Alzheimer’s disease.' : 'Explore observations alongside the clinical plan. Watch readings do not replace the care team’s advice.'}</p><button type="button" className={s.source} onClick={onChat}>Ask Star about this record <ArrowUpRight size={14}/></button></div>
    </>}
  </section>;
}
