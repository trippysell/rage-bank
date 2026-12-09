const accountSelect = document.querySelector('#account-type')
const accountBalance = document.querySelector('.account_balance')
const historyList = document.querySelector('.history_list')

const operationButtons = document.querySelectorAll('[data-operation]')
const operationPanel = document.querySelector('#operation-panel')
const operationTitle = document.querySelector('#operation-title')
const operationForm = document.querySelector('#operation-form')
const cancelButton = document.querySelector('#operation-cancel')

const operationAmount = document.querySelector('#operation-amount')
const operationMessage = document.querySelector('#operation-message')
let selectedOperation = null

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
        selectedOperation = button.dataset.operation
        operationTitle.textContent = operationTitles[selectedOperation]
        operationMessage.hidden = true
        operationForm.reset()
        operationPanel.hidden = false
    })
})

cancelButton.addEventListener('click', () => {
    operationPanel.hidden = true
    operationForm.reset()
})

operationForm.addEventListener('submit', (event) => {
    event.preventDefault()

    const amount = operationAmount.valueAsNumber 
    const account = testAccounts[accountSelect.value]

    if(!Number.isSafeInteger(amount) || amount <= 0) {
        operationMessage.textContent = 'Введи положительную целую сумму'
        operationMessage.hidden = false
        return
    }

    if (selectedOperation === 'transfer') { 
        operationMessage.textContent = 'Перевод добавим следующим шагом'
        operationMessage.hidden = false
        return
    }

    if(selectedOperation === 'withdraw' && amount > account.balance) {
        operationMessage.textContent = 'На счёте недостаточно средств'
        operationMessage.hidden = false
        return
    }

    const isDeposit = selectedOperation === 'deposit'
    const transactionAmount = isDeposit ? amount : -amount

    account.balance += transactionAmount
    account.history.unshift({
        title: operationTitles[selectedOperation],
        amount: transactionAmount
    })
    renderSelectedAccount()
    operationPanel.hidden = true
    operationForm.reset()
})

accountSelect.addEventListener('change', renderSelectedAccount)

renderSelectedAccount()