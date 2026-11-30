//! version : 0.1.0
//! license : MIT, authors : Bogdan BUCUR, candeliber.com
import { Data } from './data.js';
import { getDayIndex, toIsoDate } from './holiday-stats.js';
import { getCountdown, getDayStatus, getNextHolliday, getToday } from './romania-date.js';

var Util = {

    get: function (id) {
        return document.getElementById(id);
    },


    getDoubleDigitsFromValue: function (value) {

        value = value + '';
        if (value.length === 1) {
            value = '0' + value;
        }

        return value;
    },


    // Romanian singular vs. plural unit label ("1 oră" / "2 ore").
    pluralize: function (value, singular, plural) {
        return value === 1 ? singular : plural;
    }
};


// All dates come from romania-date.js, so they're Romanian dates wherever the visitor is.
// Don't use local Date getters (getDate, getDay...) here: those use the visitor's time zone.
var DateUtil = {


    // "30 Noiembrie", same format as the holidays table's date column.
    formatHollidayDate: function (date_str) {

        var parts = date_str.split('/');

        return Number(parts[0]) + ' ' + Data.localization.months[Number(parts[1]) - 1];
    },


    getDayNameFromDate: function (date_str) {
        return Data.localization.days[getDayIndex(date_str)];
    }
};


var View = (function () {

    var body = document.body;

    var state_badge = Util.get('state_badge');

    var headline  = Util.get('headline'),
        countdown = Util.get('countdown');

    var holliday_date = Util.get('holliday_date'),
        holliday_name = Util.get('holliday_name'),
        holliday_day  = Util.get('holliday_day');

    var countdown_days    = Util.get('countdown_days'),
        countdown_hours   = Util.get('countdown_hours'),
        countdown_minutes = Util.get('countdown_minutes'),
        countdown_seconds = Util.get('countdown_seconds');

    var countdown_days_label    = Util.get('countdown_days_label'),
        countdown_hours_label   = Util.get('countdown_hours_label'),
        countdown_minutes_label = Util.get('countdown_minutes_label'),
        countdown_seconds_label = Util.get('countdown_seconds_label');

    var hollidays_list_table = Util.get('days-list');

    return {
        body: body,
        state_badge: state_badge,
        headline: headline,
        countdown: countdown,
        holliday_date: holliday_date,
        holliday_name: holliday_name,
        holliday_day: holliday_day,
        countdown_days: countdown_days,
        countdown_hours: countdown_hours,
        countdown_minutes: countdown_minutes,
        countdown_seconds: countdown_seconds,
        countdown_days_label: countdown_days_label,
        countdown_hours_label: countdown_hours_label,
        countdown_minutes_label: countdown_minutes_label,
        countdown_seconds_label: countdown_seconds_label,
        hollidays_list_table: hollidays_list_table
    }
})();


var ViewUtil = {

    /**
     * Updates everything that depends on the day. `today` is the Romanian date
     * (YYYY-MM-DD), read once by the caller so all the parts show the same day.
     */
    updateDay: function (today) {

        ViewUtil.today = today;
        ViewUtil.nearest_holliday = getNextHolliday(Data, today);

        ViewUtil.setStateBadge();
        ViewUtil.setNearestHolliday();
        ViewUtil.updateHollidaysList();
    },


    /**
     * Toggles the work/fun theme and background scene (via body[data-state]) and
     * the header badge label, based on whether today is a weekend or holiday.
     * If there is no data for this year, it hides the badge and keeps the theme
     * rather than guess.
     */
    setStateBadge: function () {

        var status = getDayStatus(Data, ViewUtil.today),
            label;

        View.state_badge.hidden = !status;
        if (!status) {
            return;
        }

        if (status.holliday) {
            label = Data.messages.holliday_state.replace('{name}', status.holliday.name);
        } else if (status.isFree) {
            label = Data.messages.weekend_state;
        } else {
            label = Data.messages.work_state;
        }

        View.body.dataset.state = status.isFree ? 'fun' : 'work';
        View.state_badge.textContent = label;
    },


    /**
     * Sets the name and the date of the nearest holliday
     * inside the string "Următoarea zi liberă este pe data de (...)".
     * Without a next holiday in the data, it hides that text and the countdown.
     */
    setNearestHolliday: function () {

        var holliday = ViewUtil.nearest_holliday;

        View.headline.hidden = !holliday;
        View.countdown.hidden = !holliday;
        if (!holliday) {
            return;
        }

        View.holliday_date.innerHTML = DateUtil.formatHollidayDate(holliday.date);
        View.holliday_name.innerHTML = holliday.name;
        View.holliday_day.innerHTML  = DateUtil.getDayNameFromDate(holliday.date);
    },


    /**
     * Runs every second on purpose (it makes the holiday feel closer). When the
     * Romanian date changes, everything that depends on the day is updated first,
     * so midnight needs no page reload.
     */
    update: function () {

        var now = new Date(),
            today = getToday(now);

        if (today !== ViewUtil.today) {
            ViewUtil.updateDay(today);
        }

        if (ViewUtil.nearest_holliday) {
            ViewUtil.setCountdown(getCountdown(now, toIsoDate(ViewUtil.nearest_holliday.date)));
        }
    },


    setCountdown: function (left) {

        View.countdown_days.textContent    = left.days;
        View.countdown_hours.textContent   = Util.getDoubleDigitsFromValue(left.hours);
        View.countdown_minutes.textContent = Util.getDoubleDigitsFromValue(left.minutes);
        View.countdown_seconds.textContent = Util.getDoubleDigitsFromValue(left.seconds);

        View.countdown_days_label.textContent    = Util.pluralize(left.days, 'zi', 'zile');
        View.countdown_hours_label.textContent   = Util.pluralize(left.hours, 'oră', 'ore');
        View.countdown_minutes_label.textContent = Util.pluralize(left.minutes, 'minut', 'minute');
        View.countdown_seconds_label.textContent = Util.pluralize(left.seconds, 'secundă', 'secunde');
    },


    /**
     * Marks each holiday row in the table as past, future, or highlighted (the
     * next holiday, tagged "Urmează", and today's holiday, if any, tagged "Azi").
     * Rows are matched by their build-time data-date (ISO), not by position, since
     * month separator rows sit between them. Each month separator takes the past
     * look when the first holiday under it is past.
     */
    updateHollidaysList: function () {

        var today = ViewUtil.today,
            next_date = ViewUtil.nearest_holliday && toIsoDate(ViewUtil.nearest_holliday.date),
            holliday_rows = View.hollidays_list_table.querySelectorAll('tr.days-list__holliday');

        holliday_rows.forEach(function (holliday_row) {

            var date = holliday_row.dataset.date,
                is_past = date < today,
                is_today = date === today,
                is_next = date === next_date,
                name_cell = holliday_row.querySelector('.days-list__name-cell'),
                old_tag = name_cell.querySelector('.tag'),
                month_row = holliday_row.previousElementSibling;

            holliday_row.classList.toggle('days-list__holliday--past', is_past);
            holliday_row.classList.toggle('days-list__holliday--current', is_today || is_next);

            if (month_row && month_row.classList.contains('days-list__month')) {
                month_row.classList.toggle('days-list__month--past', is_past);
            }

            if (old_tag) {
                old_tag.remove();
            }

            if (is_today || is_next) {
                var tag = document.createElement('span');
                tag.className = 'tag';
                tag.textContent = is_today ? 'Azi' : 'Urmează';
                name_cell.appendChild(tag);
            }
        });
    }
}


ViewUtil.update();
setInterval(ViewUtil.update, 1000);
