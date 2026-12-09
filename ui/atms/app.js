const accountSelect = document.querySelector('#account-type')
const accountBalance = document.querySelector('.account_balance')
const historyList = document.querySelector('.history_list')

const operationButtons = document.querySelectorAll('[data-operation]')
const operationPanel = document.querySelector('#operation-panel')
const operationTitle = document.querySelector('#operation-title')
const operationForm = document.querySelector('#operation-form')
const cancelButton = document.querySelector('#operation-cancel')

const testAccounts = { 
    main: {
        balance: 5000,
        history: [
            {title: 'Пополнение', amount: 1000},
            { title: 'Снятие', amount: -500 },
        ],
    },
    savings: {
        balance: 12500,
        history: [],
    },
}

function renderSelectedAccount() {
    const account = testAccounts[accountSelect.value]

    if(!account){
        accountBalance.textContent = 'Баланс недоступен'
        historyList.replaceChildren()
        return
    }

    accountBalance.textContent = `₽ ${account.balance.toLocaleString('ru-RU')}`
    historyList.replaceChildren()

    if(account.history.length === 0) {
        const emptyMessage = document.createElement('li')
        emptyMessage.className = 'history_empty'
        emptyMessage.textContent = 'Операций пока нет'
        historyList.append(emptyMessage)
        return
    }

    for (const transaction of account.history) {
        const item = document.createElement('li')
        item.className = 'history_item'
        item.textContent = 
            `${transaction.title}: ₽${transaction.amount.toLocaleString('ru-RU')}`
        historyList.append(item)
    }

}

const operationTitles = {
    deposit: 'Пополнение',
    withdraw: 'Снятие',
    transfer: 'Перевод',
}

operationButtons.forEach((button) => {
    button.addEventListener('click', () => {
        operationTitle.textContent = operationTitles[button.dataset.operation]
        operationPanel.hidden = false
    })
})

cancelButton.addEventListener('click', () => {
    operationPanel.hidden = true
    operationForm.reset()
})

operationForm.addEventListener('submit', (event) => {
    event.preventDefault()
})

accountSelect.addEventListener('change', renderSelectedAccount)

renderSelectedAccount()